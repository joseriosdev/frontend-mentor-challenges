import { useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import sampleFeeds from '@/data/sample-feeds.json';
import { useAnnounce } from '@/hooks/useAnnounce.ts';
import * as db from '@/lib/db.ts';
import { initialLibrary, libraryReducer, type LibraryAction } from '@/lib/library.ts';
import { subscribeToChanges, type StoreName } from '@/lib/sync.ts';
import type { Announce } from './announcer-context.ts';
import { LibraryContext, type LibraryActions } from './library-context.ts';

const EMPTY: db.LibrarySnapshot = { feeds: [], categories: [], items: [], readIds: [], bookmarks: [] };

// The stores whose changes in another tab mean "reload the library here"
const LIBRARY_STORES = new Set<StoreName>(['feeds', 'categories', 'items', 'readItems', 'bookmarks']);

// Module-level promise: the first load (and seed) happens once per page, even
// though StrictMode runs effects twice in development. Two seeds racing would
// break the unique "url" index on feeds.
let firstLoad: Promise<db.LibrarySnapshot> | null = null;

function loadOnce(): Promise<db.LibrarySnapshot> {
  firstLoad ??= (async () => {
    if (!(await db.isSeeded())) {
      await db.seedLibrary(sampleFeeds as db.SampleFeeds, new Date().toISOString());
    }
    return db.loadLibrary();
  })().catch((error: unknown) => {
    // IndexedDB can be unavailable (some private modes): run with an empty library
    console.error('Frontpage: could not open the library', error);
    return EMPTY;
  });
  return firstLoad;
}

/**
 * Optimistic actions: dispatch first (the UI answers instantly), then write.
 * If the write fails, undo it and say so: the screen never shows a state that
 * isn't saved. The undo is the inverse action, or, when that would be costly
 * to build (a removed feed and its 200 items), a reload of what is stored.
 */
function createActions(dispatch: Dispatch<LibraryAction>, announce: Announce): LibraryActions {
  function reloadFromStorage() {
    db.loadLibrary()
      .then((snapshot) => dispatch({ type: 'libraryLoaded', ...snapshot }))
      .catch(() => {});
  }
  function persist(write: Promise<void>, undo: LibraryAction | (() => void)) {
    write.catch(() => {
      if (typeof undo === 'function') undo();
      else dispatch(undo);
      announce("Couldn't save. Your change was undone.", { assertive: true });
    });
  }
  return {
    markRead(ids) {
      if (ids.length === 0) return;
      dispatch({ type: 'itemsMarkedRead', ids });
      persist(db.markRead(ids, new Date().toISOString()), { type: 'itemsMarkedUnread', ids });
    },
    markUnread(ids) {
      if (ids.length === 0) return;
      dispatch({ type: 'itemsMarkedUnread', ids });
      persist(db.markUnread(ids), { type: 'itemsMarkedRead', ids });
    },
    editFeed(feed, patch) {
      dispatch({ type: 'feedUpdated', id: feed.id, patch });
      const before = { customTitle: feed.customTitle, categoryId: feed.categoryId };
      persist(db.patchFeed(feed.id, patch), { type: 'feedUpdated', id: feed.id, patch: before });
    },
    removeFeed(id) {
      dispatch({ type: 'feedRemoved', id });
      persist(db.deleteFeed(id), reloadFromStorage);
    },
  };
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(libraryReducer, initialLibrary);
  const announce = useAnnounce();

  useEffect(() => {
    let active = true;
    void loadOnce().then((snapshot) => {
      if (active) dispatch({ type: 'libraryLoaded', ...snapshot });
    });
    return () => {
      active = false;
    };
  }, []);

  // Another tab wrote to IndexedDB: reload. A refresh there writes once per
  // feed, so bursts are coalesced into one reload 150 ms after the last message.
  useEffect(() => {
    let timer: number | undefined;
    const unsubscribe = subscribeToChanges((stores) => {
      if (!stores.some((store) => LIBRARY_STORES.has(store))) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        db.loadLibrary()
          .then((snapshot) => dispatch({ type: 'libraryLoaded', ...snapshot }))
          .catch(() => {});
      }, 150);
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  const actions = useMemo(() => createActions(dispatch, announce), [announce]);
  const value = useMemo(() => ({ state, dispatch, actions }), [state, actions]);
  return <LibraryContext value={value}>{children}</LibraryContext>;
}
