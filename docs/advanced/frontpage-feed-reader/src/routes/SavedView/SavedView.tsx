import { Bookmark as BookmarkIcon, Search, SearchX } from 'lucide-react';
import { useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { EmptyState } from '@/components/EmptyState/EmptyState.tsx';
import { ItemList } from '@/components/ItemList/ItemList.tsx';
import { LayoutSwitcher } from '@/components/LayoutSwitcher/LayoutSwitcher.tsx';
import type { SavedInfo } from '@/components/ItemRow/ItemRow.tsx';
import { ListToolbar } from '@/components/ListToolbar/ListToolbar.tsx';
import { SkeletonRows } from '@/components/Skeleton/Skeleton.tsx';
import { SortMenu } from '@/components/SortMenu/SortMenu.tsx';
import { useAnnounce } from '@/hooks/useAnnounce.ts';
import { useLibrary } from '@/hooks/useLibrary.ts';
import { useNow } from '@/hooks/useNow.ts';
import { usePrefs } from '@/hooks/usePrefs.ts';
import type { RestoreState } from '@/hooks/useRouteFocus.ts';
import { useUndoToast } from '@/hooks/useUndoToast.ts';
import { feedTitle, savedEntries, type SavedEntry } from '@/lib/library.ts';
import { matchesAll, searchTerms } from '@/lib/search.ts';
import type { Item, SavedSort } from '@/lib/types.ts';
import styles from './SavedView.module.scss';

const SORT_OPTIONS: { value: SavedSort; label: string }[] = [
  { value: 'saved', label: 'Date saved' },
  { value: 'published', label: 'Date published' },
];

/** The article opened from Saved, to come back to it (module level, like FeedView's listMemory). */
let lastOpened: { itemId: string; scrollY: number } | null = null;

/**
 * Saved articles, from their bookmark snapshots: an article stays here after
 * its feed is removed or the item is pruned. Search within filters as you type.
 */
export function SavedView() {
  const { state, dispatch, actions } = useLibrary();
  const { prefs, dispatch: prefsDispatch } = usePrefs();
  const announce = useAnnounce();
  const showUndo = useUndoToast();
  const location = useLocation();
  const now = useNow();
  const searchId = useId();
  const searchInput = useRef<HTMLInputElement>(null);
  const [backFromReader] = useState(() => !!(location.state as RestoreState | null)?.restoreScroll);

  // The input updates at once; the filtering uses the deferred copy, so a
  // long list never makes typing lag
  // "Search Saved instead" (from a search with no results) passes its query
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const deferredQuery = useDeferredValue(query);
  const terms = useMemo(() => searchTerms(deferredQuery), [deferredQuery]);

  const entries = useMemo(() => savedEntries(state, prefs.savedSort), [state, prefs.savedSort]);
  const matches = useMemo(() => {
    if (terms.length === 0) return entries;
    const sourceOf = (e: SavedEntry) => {
      const feed = state.feeds[e.item.feedId];
      return feed ? feedTitle(feed) : e.bookmark.snapshot.feedTitle;
    };
    return entries.filter((e) => matchesAll(`${e.item.title} ${e.item.excerpt} ${sourceOf(e)}`, terms));
  }, [entries, terms, state.feeds]);

  const savedInfo = useMemo(
    () =>
      Object.fromEntries(
        entries.map((e): [string, SavedInfo] => [
          e.item.id,
          { savedAt: e.bookmark.savedAt, sourceTitle: e.bookmark.snapshot.feedTitle, archived: e.archived, sourceRemoved: e.sourceRemoved },
        ]),
      ),
    [entries],
  );
  const groups = useMemo(() => [{ key: 'saved', label: '', items: matches.map((e) => e.item) }], [matches]);

  function openItem(item: Item) {
    const archived = savedInfo[item.id]?.archived;
    if (!archived && !state.readIds.has(item.id)) actions.markRead([item.id]);
    if (!item.hasFullContent) return; // opens the original in a new tab
    // Prev/next walk the saved articles the library still has
    const ids = matches.filter((e) => !e.archived).map((e) => e.item.id);
    dispatch({ type: 'listViewed', list: { ids, path: '/app/saved', title: 'Saved' } });
    lastOpened = { itemId: item.id, scrollY: window.scrollY };
  }

  // Removing from Saved removes the row (and the focused button with it): focus
  // moves to the next row's title, the previous one, or the h1. A ref, not
  // state: nothing renders from it, the effect just reads it after the commit
  // that removed the row.
  const focusTarget = useRef<string | null>(null);
  useEffect(() => {
    if (!focusTarget.current) return;
    const link = document.getElementById(`item-title-${focusTarget.current}`)?.querySelector('a');
    (link ?? document.querySelector<HTMLElement>('#main h1'))?.focus();
    focusTarget.current = null;
  });

  function toggleSaved(item: Item) {
    const bookmark = state.bookmarks[item.id];
    if (!bookmark) return;
    const index = matches.findIndex((e) => e.item.id === item.id);
    const neighbor = matches[index + 1] ?? matches[index - 1];
    actions.toggleBookmark(item);
    focusTarget.current = neighbor ? neighbor.item.id : 'heading';
    // The toast is a polite live region: it is the announcement
    showUndo('Removed from Saved.', () => {
      actions.restoreBookmark(bookmark);
      announce('Back in Saved');
    });
  }

  function toggleRead(item: Item, unread: boolean) {
    if (unread) actions.markRead([item.id]);
    else actions.markUnread([item.id]);
    announce(unread ? 'Marked as read' : 'Marked as unread');
  }

  function clearSearch() {
    setQuery('');
    searchInput.current?.focus();
  }

  // Back from the reader: same scroll position, focus on the article opened
  // (useRouteFocus steps aside for this navigation; see FeedView)
  const restored = useRef(false);
  useLayoutEffect(() => {
    if (!backFromReader || restored.current || state.status !== 'ready') return;
    restored.current = true;
    const link = lastOpened && document.getElementById(`item-title-${lastOpened.itemId}`)?.querySelector('a');
    window.scrollTo(0, link && lastOpened ? lastOpened.scrollY : 0);
    (link || document.querySelector<HTMLElement>('#main h1'))?.focus({ preventScroll: true });
  });

  const searching = terms.length > 0;
  const noun = entries.length === 1 ? 'article' : 'articles';

  return (
    <div className={styles.view} data-layout={prefs.layout}>
      <title>Saved · Frontpage</title>
      <ListToolbar title="Saved" count={`${entries.length} saved`}>
        <LayoutSwitcher value={prefs.layout} onChange={(layout) => prefsDispatch({ type: 'prefsChanged', patch: { layout } })} />
        <SortMenu
          value={prefs.savedSort}
          options={SORT_OPTIONS}
          onChange={(savedSort) => prefsDispatch({ type: 'prefsChanged', patch: { savedSort } })}
        />
      </ListToolbar>

      {entries.length > 0 && (
        <form role="search" className={styles.search} onSubmit={(event) => event.preventDefault()}>
          <label htmlFor={searchId} className="visually-hidden">
            Search saved
          </label>
          <Search size={16} aria-hidden="true" className={styles.searchIcon} />
          <input
            ref={searchInput}
            id={searchId}
            type="search"
            className={styles.searchInput}
            placeholder="Search saved articles…"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </form>
      )}
      {/* Always rendered: a live region must exist before its text changes */}
      <p role="status" className={searching ? styles.status : 'visually-hidden'}>
        {searching ? `${matches.length} of ${entries.length} saved ${noun} match "${deferredQuery.trim()}"` : ''}
      </p>

      <div aria-busy={state.status !== 'ready'}>
        {state.status !== 'ready' ? (
          <SkeletonRows layout={prefs.layout} />
        ) : entries.length === 0 ? (
          <EmptyState icon={BookmarkIcon} title="Nothing saved yet">
            Use the bookmark button on any article to read it later.
          </EmptyState>
        ) : matches.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={`No saved articles match "${deferredQuery.trim()}"`}
            action={
              <button type="button" className={styles.clearButton} onClick={clearSearch}>
                Clear search
              </button>
            }
          >
            Check the spelling or try fewer words.
          </EmptyState>
        ) : (
          <ItemList
            groups={groups}
            layout={prefs.layout}
            feeds={state.feeds}
            categories={state.categories}
            readIds={state.readIds}
            bookmarks={state.bookmarks}
            savedInfo={savedInfo}
            showCategory
            now={now}
            onOpen={openItem}
            onToggleRead={toggleRead}
            onToggleSaved={toggleSaved}
          />
        )}
      </div>
    </div>
  );
}
