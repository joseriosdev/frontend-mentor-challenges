import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, type Dispatch, type ReactNode } from 'react';
import sampleFeeds from '@/data/sample-feeds.json';
import { useAnnounce } from '@/hooks/useAnnounce.ts';
import * as db from '@/lib/db.ts';
import { existingCategoryId, initialLibrary, libraryReducer, nextColorIndex, snapshotOf, type LibraryAction, type LibraryState } from '@/lib/library.ts';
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
function createActions(
  dispatch: Dispatch<LibraryAction>,
  announce: Announce,
  getState: () => LibraryState,
): LibraryActions {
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
    // The inverse of a toggle is the same toggle, carrying what it removes:
    // un-saving and undoing brings back the original savedAt and snapshot, so
    // the item returns to its place in Saved, not to the top.
    toggleBookmark(item) {
      const state = getState();
      const existing = state.bookmarks[item.id];
      if (existing) {
        const restore: LibraryAction = { type: 'bookmarkToggled', itemId: item.id, snapshot: existing.snapshot, at: existing.savedAt };
        dispatch(restore);
        persist(db.deleteBookmark(item.id), restore);
        return false;
      }
      const bookmark = { itemId: item.id, savedAt: new Date().toISOString(), snapshot: snapshotOf(item, state.feeds[item.feedId]) };
      const save: LibraryAction = { type: 'bookmarkToggled', itemId: item.id, snapshot: bookmark.snapshot, at: bookmark.savedAt };
      dispatch(save);
      persist(db.putBookmark(bookmark), save);
      return true;
    },
    restoreBookmark(bookmark) {
      if (getState().bookmarks[bookmark.itemId]) return; // saved again meanwhile
      const restore: LibraryAction = { type: 'bookmarkToggled', itemId: bookmark.itemId, snapshot: bookmark.snapshot, at: bookmark.savedAt };
      dispatch(restore);
      persist(db.putBookmark(bookmark), restore);
    },
    editFeed(feed, edit) {
      // Checked against the latest state: the category may be gone by now
      const patch = { ...edit, categoryId: existingCategoryId(getState().categories, edit.categoryId) };
      dispatch({ type: 'feedUpdated', id: feed.id, patch });
      const before = { customTitle: feed.customTitle, categoryId: feed.categoryId };
      persist(db.patchFeed(feed.id, patch), { type: 'feedUpdated', id: feed.id, patch: before });
    },
    removeFeed(id) {
      dispatch({ type: 'feedRemoved', id });
      persist(db.deleteFeed(id), reloadFromStorage);
    },

    // Categories. What to save is what the reducer makes of the action: the
    // same function decides the next state for the screen and for storage.
    addCategory(name) {
      const { categories } = getState();
      const category = { id: crypto.randomUUID(), name: name.trim(), order: categories.length, colorIndex: nextColorIndex(categories) };
      dispatch({ type: 'categoryAdded', category });
      persist(db.putCategories([category]), reloadFromStorage);
      return category;
    },
    renameCategory(id, name) {
      const before = getState().categories.find((c) => c.id === id);
      if (!before) return;
      const action: LibraryAction = { type: 'categoryRenamed', id, name: name.trim() };
      const renamed = libraryReducer(getState(), action).categories.filter((c) => c.id === id);
      dispatch(action);
      persist(db.putCategories(renamed), { type: 'categoryRenamed', id, name: before.name });
    },
    moveCategory(id, direction) {
      const action: LibraryAction = { type: 'categoryMoved', id, direction };
      const next = libraryReducer(getState(), action);
      if (next === getState()) return; // already first/last
      dispatch(action);
      const undo: LibraryAction = { type: 'categoryMoved', id, direction: direction === 'up' ? 'down' : 'up' };
      persist(db.putCategories(next.categories), undo);
    },
    deleteCategory(id, moveFeedsTo) {
      const action: LibraryAction = { type: 'categoryDeleted', id, moveFeedsTo };
      const remaining = libraryReducer(getState(), action).categories; // renumbered
      dispatch(action);
      persist(db.deleteCategory(id, moveFeedsTo, remaining), reloadFromStorage);
    },

    // Not optimistic: it creates records we don't have yet. The new feeds
    // arrive unfetched, and useFeedRefresh fetches feeds that were never fetched.
    async restoreSampleFeeds() {
      const added = await db.seedLibrary(sampleFeeds as db.SampleFeeds, new Date().toISOString());
      dispatch({ type: 'libraryLoaded', ...(await db.loadLibrary()) });
      return added;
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

  // The latest state for the actions (they run in event handlers, after
  // render). Synced after commit: writing a ref during render is unsafe, as
  // a render React throws away would leave a wrong value behind.
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  });
  const getState = useCallback(() => stateRef.current, []);
  // createActions only stores getState; the actions call it from event
  // handlers, never while rendering. (Saving categories from an effect on
  // state.categories instead would also fire on reloads from other tabs, and
  // each write would make the other tab reload: a loop between tabs.)
  // oxlint-disable-next-line react/refs -- getState is read in handlers only
  const actions = useMemo(() => createActions(dispatch, announce, getState), [announce, getState]);
  const value = useMemo(() => ({ state, dispatch, actions }), [state, actions]);
  return <LibraryContext value={value}>{children}</LibraryContext>;
}
