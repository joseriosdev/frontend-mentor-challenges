import { useEffect, useMemo, useReducer, type ReactNode } from 'react';
import sampleFeeds from '@/data/sample-feeds.json';
import { isSeeded, loadLibrary, seedLibrary, type LibrarySnapshot, type SampleFeeds } from '@/lib/db.ts';
import { initialLibrary, libraryReducer } from '@/lib/library.ts';
import { LibraryContext } from './library-context.ts';

const EMPTY: LibrarySnapshot = { feeds: [], categories: [], items: [], readIds: [], bookmarks: [] };

// Module-level promise: the first load (and seed) happens once per page, even
// though StrictMode runs effects twice in development. Two seeds racing would
// break the unique "url" index on feeds.
let firstLoad: Promise<LibrarySnapshot> | null = null;

function loadOnce(): Promise<LibrarySnapshot> {
  firstLoad ??= (async () => {
    if (!(await isSeeded())) {
      await seedLibrary(sampleFeeds as SampleFeeds, new Date().toISOString());
    }
    return loadLibrary();
  })().catch((error: unknown) => {
    // IndexedDB can be unavailable (some private modes): run with an empty library
    console.error('Frontpage: could not open the library', error);
    return EMPTY;
  });
  return firstLoad;
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(libraryReducer, initialLibrary);

  useEffect(() => {
    let active = true;
    void loadOnce().then((snapshot) => {
      if (active) dispatch({ type: 'libraryLoaded', ...snapshot });
    });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <LibraryContext value={value}>{children}</LibraryContext>;
}
