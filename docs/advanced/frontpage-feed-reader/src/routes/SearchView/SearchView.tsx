import { History, Search, SearchX } from 'lucide-react';
import { useDeferredValue, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { EmptyState } from '@/components/EmptyState/EmptyState.tsx';
import { ItemList } from '@/components/ItemList/ItemList.tsx';
import { SkeletonRows } from '@/components/Skeleton/Skeleton.tsx';
import { useAnnounce } from '@/hooks/useAnnounce.ts';
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll.ts';
import { useLibrary } from '@/hooks/useLibrary.ts';
import { useNow } from '@/hooks/useNow.ts';
import { usePrefs } from '@/hooks/usePrefs.ts';
import type { RestoreState } from '@/hooks/useRouteFocus.ts';
import { PAGE_SIZE } from '@/hooks/useVisibleItems.ts';
import { feedTitle, UNCATEGORIZED } from '@/lib/library.ts';
import { withRecentSearch } from '@/lib/prefs.ts';
import { searchItems, searchTerms, type DateRange } from '@/lib/search.ts';
import type { Item } from '@/lib/types.ts';
import styles from './SearchView.module.scss';

const RANGES: { value: DateRange; label: string }[] = [
  { value: 'any', label: 'Any time' },
  { value: 'day', label: 'Past 24 hours' },
  { value: 'week', label: 'Past week' },
  { value: 'month', label: 'Past month' },
];

function parseRange(value: string | null): DateRange {
  return RANGES.some((r) => r.value === value) ? (value as DateRange) : 'any';
}

/** The result opened from search, to come back to it (see FeedView's listMemory). */
let lastOpened: { itemId: string; scrollY: number } | null = null;

/**
 * Every item, filtered by the URL: ?q=&feed=&category=&range=. The URL is the
 * state, so a search is a link, survives a reload, and the top bar field and
 * this page always agree.
 */
export function SearchView() {
  const { state, dispatch, actions } = useLibrary();
  const { prefs, dispatch: prefsDispatch } = usePrefs();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const announce = useAnnounce();
  const now = useNow();
  const ids = useId();
  const [backFromReader] = useState(() => !!(location.state as RestoreState | null)?.restoreScroll);

  const q = params.get('q') ?? '';
  const feedId = params.get('feed') ?? '';
  const categoryId = params.get('category') ?? '';
  const range = parseRange(params.get('range'));
  const filtersActive = Boolean(feedId || categoryId || range !== 'any');

  // The field updates at once; results follow the deferred query, so typing
  // never waits for the search (React renders the old results meanwhile)
  const deferredQ = useDeferredValue(q);
  const terms = useMemo(() => searchTerms(deferredQ), [deferredQ]);
  const results = useMemo(
    () =>
      searchItems(Object.values(state.items), deferredQ, {
        feeds: state.feeds,
        feedId: feedId || undefined,
        categoryId: categoryId || undefined,
        range,
        now,
      }),
    [state.items, state.feeds, deferredQ, feedId, categoryId, range, now],
  );

  const feeds = useMemo(
    () => Object.values(state.feeds).sort((a, b) => feedTitle(a).localeCompare(feedTitle(b))),
    [state.feeds],
  );
  const hasUncategorized = feeds.some((f) => f.categoryId === null);

  function setParam(name: string, value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true },
    );
  }

  function clearFilters() {
    setParams(q ? { q } : {}, { replace: true });
    document.getElementById(`${ids}-feed`)?.focus();
    announce('Filters cleared');
  }

  function focusHeading() {
    document.querySelector<HTMLElement>('#main h1')?.focus();
  }

  function searchAgain(query: string) {
    prefsDispatch({ type: 'prefsChanged', patch: { recentSearches: withRecentSearch(prefs.recentSearches, query) } });
    setParams({ q: query });
    focusHeading(); // the recent list goes away; the h1 and the results stay
  }

  function clearRecent() {
    prefsDispatch({ type: 'prefsChanged', patch: { recentSearches: [] } });
    focusHeading();
    announce('Recent searches cleared');
  }

  function openItem(item: Item) {
    if (!state.readIds.has(item.id)) actions.markRead([item.id]);
    if (!item.hasFullContent) return;
    const list = { ids: results.map((i) => i.id), path: `${location.pathname}${location.search}`, title: 'Search' };
    dispatch({ type: 'listViewed', list });
    lastOpened = { itemId: item.id, scrollY: window.scrollY };
  }

  function toggleRead(item: Item, unread: boolean) {
    if (unread) actions.markRead([item.id]);
    else actions.markUnread([item.id]);
    announce(unread ? 'Marked as read' : 'Marked as unread');
  }

  function toggleSaved(item: Item) {
    announce(actions.toggleBookmark(item) ? 'Saved' : 'Removed from Saved');
  }

  // Back from the reader: same scroll position and focus on the result opened
  const restored = useRef(false);
  useLayoutEffect(() => {
    if (!backFromReader || restored.current || state.status !== 'ready') return;
    restored.current = true;
    const link = lastOpened && document.getElementById(`item-title-${lastOpened.itemId}`)?.querySelector('a');
    window.scrollTo(0, link && lastOpened ? lastOpened.scrollY : 0);
    (link || document.querySelector<HTMLElement>('#main h1'))?.focus({ preventScroll: true });
  });

  const query = deferredQ.trim();
  const status = query ? `${results.length} ${results.length === 1 ? 'result' : 'results'} for "${query}"` : '';

  return (
    <div className={styles.view}>
      <title>{q.trim() ? `Search: ${q.trim()} · Frontpage` : 'Search · Frontpage'}</title>
      <div className={styles.header}>
        <h1 tabIndex={-1} className={styles.title}>
          Search
        </h1>
        {/* Always rendered: a live region must exist before its text changes */}
        <p role="status" className={styles.status}>
          {status}
        </p>
      </div>

      <fieldset className={styles.filters}>
        <legend className="visually-hidden">Filter results</legend>
        <div className={styles.filter}>
          <label htmlFor={`${ids}-feed`}>Feed</label>
          <select id={`${ids}-feed`} value={feedId} onChange={(e) => setParam('feed', e.target.value)}>
            <option value="">All feeds</option>
            {feeds.map((f) => (
              <option key={f.id} value={f.id}>
                {feedTitle(f)}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.filter}>
          <label htmlFor={`${ids}-category`}>Category</label>
          <select id={`${ids}-category`} value={categoryId} onChange={(e) => setParam('category', e.target.value)}>
            <option value="">All categories</option>
            {state.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            {hasUncategorized && <option value={UNCATEGORIZED}>Uncategorized</option>}
          </select>
        </div>
        <div className={styles.filter}>
          <label htmlFor={`${ids}-range`}>Date</label>
          <select id={`${ids}-range`} value={range} onChange={(e) => setParam('range', e.target.value === 'any' ? '' : e.target.value)}>
            {RANGES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        {filtersActive && (
          <button type="button" className={styles.button} onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </fieldset>

      <div aria-busy={state.status !== 'ready'}>
        {state.status !== 'ready' ? (
          <SkeletonRows />
        ) : !query ? (
          prefs.recentSearches.length > 0 ? (
            <section aria-labelledby={`${ids}-recent`} className={styles.recent}>
              <div className={styles.recentHeader}>
                <h2 id={`${ids}-recent`} className={styles.recentTitle}>
                  Recent searches
                </h2>
                <button type="button" className={styles.button} onClick={clearRecent}>
                  Clear<span className="visually-hidden"> recent searches</span>
                </button>
              </div>
              <ul role="list" className={styles.recentList}>
                {prefs.recentSearches.map((recent) => (
                  <li key={recent}>
                    <button type="button" className={styles.recentItem} onClick={() => searchAgain(recent)}>
                      <History size={16} aria-hidden="true" />
                      {recent}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <EmptyState icon={Search} title="Search every article">
              Type in the search box at the top. Titles, summaries and feed names all count.
            </EmptyState>
          )
        ) : results.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={`No articles match "${query}"`}
            action={
              <div className={styles.suggestions}>
                <p>Try:</p>
                <ul>
                  <li>checking the spelling</li>
                  <li>fewer or shorter words</li>
                  {filtersActive && (
                    <li>
                      <button type="button" className={styles.linkButton} onClick={clearFilters}>
                        clearing the filters
                      </button>
                    </li>
                  )}
                  <li>
                    <Link to={`/app/saved?q=${encodeURIComponent(query)}`}>searching Saved instead</Link>
                  </li>
                </ul>
              </div>
            }
          />
        ) : (
          <Results
            key={`${query}|${feedId}|${categoryId}|${range}`}
            results={results}
            terms={terms}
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

interface ResultsProps {
  results: Item[];
  terms: string[];
  now: number;
  onOpen: (item: Item) => void;
  onToggleRead: (item: Item, unread: boolean) => void;
  onToggleSaved: (item: Item) => void;
}

/** One page of results at a time. Keyed by the search, so a new one starts at 30. */
function Results({ results, terms, now, onOpen, onToggleRead, onToggleSaved }: ResultsProps) {
  const { state } = useLibrary();
  const announce = useAnnounce();
  const [pages, setPages] = useState(1);
  const shown = useMemo(() => results.slice(0, pages * PAGE_SIZE), [results, pages]);
  const hasMore = shown.length < results.length;
  // Ranked, not by day: one plain group (title matches first)
  const groups = useMemo(() => [{ key: 'results', label: '', items: shown }], [shown]);

  function showMore() {
    setPages((p) => p + 1);
    announce(`Showing ${Math.min(shown.length + PAGE_SIZE, results.length)} of ${results.length} results`);
  }
  const sentinelRef = useInfiniteScroll(showMore, hasMore, shown.length);

  return (
    <>
      <ItemList
        groups={groups}
        feeds={state.feeds}
        categories={state.categories}
        readIds={state.readIds}
        bookmarks={state.bookmarks}
        highlight={terms}
        showCategory
        now={now}
        onOpen={onOpen}
        onToggleRead={onToggleRead}
        onToggleSaved={onToggleSaved}
      />
      {hasMore && (
        <div ref={sentinelRef} className={styles.more}>
          <button type="button" className={styles.button} onClick={showMore}>
            Load more
          </button>
        </div>
      )}
    </>
  );
}
