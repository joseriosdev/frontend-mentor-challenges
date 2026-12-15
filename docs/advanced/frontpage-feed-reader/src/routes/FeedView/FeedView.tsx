import { AlertTriangle, CheckCheck, FolderOpen, Inbox, RefreshCw, Rss, SearchX } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useOutletContext, useParams } from 'react-router';
import { EmptyState } from '@/components/EmptyState/EmptyState.tsx';
import { ItemList } from '@/components/ItemList/ItemList.tsx';
import { LayoutSwitcher } from '@/components/LayoutSwitcher/LayoutSwitcher.tsx';
import { ListToolbar } from '@/components/ListToolbar/ListToolbar.tsx';
import { SkeletonRows } from '@/components/Skeleton/Skeleton.tsx';
import { SortMenu } from '@/components/SortMenu/SortMenu.tsx';
import { useAnnounce } from '@/hooks/useAnnounce.ts';
import type { FeedRefresh } from '@/hooks/useFeedRefresh.ts';
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll.ts';
import { useLibrary } from '@/hooks/useLibrary.ts';
import { useNow } from '@/hooks/useNow.ts';
import { useUndoToast } from '@/hooks/useUndoToast.ts';
import { usePrefs } from '@/hooks/usePrefs.ts';
import type { RestoreState } from '@/hooks/useRouteFocus.ts';
import { PAGE_SIZE, useVisibleItems } from '@/hooks/useVisibleItems.ts';
import { feedHealth, looksDead } from '@/lib/fetch-status.ts';
import { formatRelativeTime } from '@/lib/format.ts';
import { feedTitle, groupByDay, newestItemDates, UNCATEGORIZED, unreadCounts, unreadIdsIn, type LibraryState } from '@/lib/library.ts';
import type { Feed, Item, ListFilter, SortOrder } from '@/lib/types.ts';
import styles from './FeedView.module.scss';

/**
 * All Items, one category or one feed: the route params pick the filter.
 * The list below is keyed by the filter, so moving from Frontend to Design
 * mounts a fresh list: paging starts again at 30 without any reset code.
 */
export function FeedView() {
  const { categoryId, feedId } = useParams();
  const filter = useMemo<ListFilter>(
    () =>
      categoryId ? { kind: 'category', id: categoryId } : feedId ? { kind: 'feed', id: feedId } : { kind: 'all' },
    [categoryId, feedId],
  );
  return <ListView key={`${filter.kind}:${'id' in filter ? filter.id : ''}`} filter={filter} />;
}

/**
 * Where each list was left when an article was opened: scroll position, how
 * many pages were shown, which item. Module level: it outlives the unmounted
 * list (the reader replaces it) and resets on reload, which is what we want.
 */
const SORT_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
];

const listMemory = new Map<string, { scrollY: number; pages: number; itemId: string }>();

interface Scope {
  title: string;
  /** The feeds this list draws from */
  feeds: Feed[];
  unread: number;
  /** The id in the URL matches no category/feed (once the library is loaded) */
  missing: boolean;
}

/** What a filter means in the current library: its title, feeds and unread count. */
function describeScope(state: LibraryState, filter: ListFilter): Scope {
  const counts = unreadCounts(state);
  const allFeeds = Object.values(state.feeds);
  switch (filter.kind) {
    case 'all':
      return { title: 'All Items', feeds: allFeeds, unread: counts.total, missing: false };
    case 'category': {
      if (filter.id === UNCATEGORIZED) {
        const feeds = allFeeds.filter((f) => f.categoryId === null);
        return { title: 'Uncategorized', feeds, unread: counts.uncategorized, missing: false };
      }
      const category = state.categories.find((c) => c.id === filter.id);
      return {
        title: category?.name ?? 'Category not found',
        feeds: allFeeds.filter((f) => f.categoryId === filter.id),
        unread: counts.byCategory[filter.id] ?? 0,
        missing: !category,
      };
    }
    case 'feed': {
      const feed = state.feeds[filter.id];
      return {
        title: feed ? feedTitle(feed) : 'Feed not found',
        feeds: feed ? [feed] : [],
        unread: counts.byFeed[filter.id] ?? 0,
        missing: !feed,
      };
    }
  }
}

function ListView({ filter }: { filter: ListFilter }) {
  const { state, dispatch, actions } = useLibrary();
  const location = useLocation();
  // Captured once, on mount: are we coming back from the reader? `restore` is
  // undefined when there is nothing stored (after a reload, or a direct link
  // to the article); the list still owns focus then, see the layout effect.
  const [backFromReader] = useState(() => !!(location.state as RestoreState | null)?.restoreScroll);
  const [restore] = useState(() => (backFromReader ? listMemory.get(location.pathname) : undefined));
  const { prefs, dispatch: prefsDispatch } = usePrefs();
  const announce = useAnnounce();
  const showUndo = useUndoToast();
  const { refreshAll, retryFeed } = useOutletContext<FeedRefresh>();
  const now = useNow();

  const scope = useMemo(() => describeScope(state, filter), [state, filter]);
  const { items, shown, hasMore, loadMore, pages } = useVisibleItems(state, filter, prefs.sort, restore?.pages);
  const groups = useMemo(() => groupByDay(shown, new Date(now)), [shown, now]);

  function showMore() {
    loadMore();
    announce(`Showing ${Math.min(shown.length + PAGE_SIZE, items.length)} of ${items.length} items`);
  }
  function openItem(item: Item) {
    if (!state.readIds.has(item.id)) actions.markRead([item.id]);
    if (!item.hasFullContent) return; // the original opens in a new tab; we stay here
    // The reader walks this list (prev/next) and links back to it
    dispatch({ type: 'listViewed', list: { ids: items.map((i) => i.id), path: location.pathname, title: scope.title } });
    listMemory.set(location.pathname, { scrollY: window.scrollY, pages, itemId: item.id });
  }

  // Empty front page → "Restore the 19 sample feeds". The button disappears
  // with the empty state, so focus goes to the h1 (it stays) and the loading
  // line takes over while the restored feeds are fetched.
  const [restoring, setRestoring] = useState(false);
  async function restoreSamples() {
    if (restoring) return;
    setRestoring(true);
    const added = await actions.restoreSampleFeeds().catch(() => -1);
    setRestoring(false);
    if (added < 0) return announce("Couldn't restore the sample feeds. Try again.", { assertive: true });
    document.querySelector<HTMLElement>('#main h1')?.focus();
    announce(`Restored ${added} sample ${added === 1 ? 'feed' : 'feeds'}. Loading their articles…`);
  }

  function toggleRead(item: Item, unread: boolean) {
    if (unread) actions.markRead([item.id]);
    else actions.markUnread([item.id]);
    announce(unread ? 'Marked as read' : 'Marked as unread');
  }

  function toggleSaved(item: Item) {
    announce(actions.toggleBookmark(item) ? 'Saved' : 'Removed from Saved');
  }

  // Undo restores exactly the ids this click changed: items read earlier stay read
  function markAllRead() {
    const ids = unreadIdsIn(state, filter);
    if (ids.length === 0) return;
    actions.markRead(ids);
    const noun = ids.length === 1 ? 'item' : 'items';
    showUndo(`Marked ${ids.length} ${noun} as read.`, () => {
      actions.markUnread(ids);
      announce(`${ids.length} ${noun} unread again`);
    });
  }

  const sentinelRef = useInfiniteScroll(showMore, hasMore, shown.length);

  // First visit: until every feed of this list has answered once, keep the
  // skeleton. Streaming each feed in as it lands would insert items above the
  // ones on screen (newest first) and shove the page down ~15 times: a layout
  // shift score of 3 instead of 0. Later visits render from IndexedDB at once.
  const pending = scope.feeds.filter((f) => !f.lastFetchedAt).length;
  const loading = state.status !== 'ready' || pending > 0;

  const refreshing = Object.keys(state.fetching).length > 0;
  // A single-feed view of a failing feed explains what's wrong, with a retry
  const viewedFeed = filter.kind === 'feed' ? state.feeds[filter.id] : undefined;
  const failing =
    viewedFeed && feedHealth(viewedFeed, newestItemDates(state)[viewedFeed.id] ?? null, now) === 'error' ? viewedFeed : undefined;

  // Back from the reader: same scroll position, focus on the article we opened.
  // A layout effect runs before paint, so the list never flashes at the top.
  // useRouteFocus stepped aside for this navigation, so with nothing stored
  // we do its job ourselves: top of the page, focus on the h1.
  const restored = useRef(false);
  useLayoutEffect(() => {
    if (!backFromReader || restored.current) return;
    if (!restore) {
      restored.current = true;
      window.scrollTo(0, 0);
      document.querySelector<HTMLElement>('#main h1')?.focus({ preventScroll: true });
      return;
    }
    if (loading) return;
    restored.current = true;
    window.scrollTo(0, restore.scrollY);
    document.getElementById(`item-title-${restore.itemId}`)?.querySelector('a')?.focus({ preventScroll: true });
  });

  return (
    <div className={styles.view} data-layout={prefs.layout}>
      <title>{`${scope.title} · Frontpage`}</title>
      <ListToolbar title={scope.title} count={`${scope.unread} unread`}>
        <LayoutSwitcher value={prefs.layout} onChange={(layout) => prefsDispatch({ type: 'prefsChanged', patch: { layout } })} />
        <SortMenu value={prefs.sort} options={SORT_OPTIONS} onChange={(sort) => prefsDispatch({ type: 'prefsChanged', patch: { sort } })} />
        <button
          type="button"
          className={styles.toolButton}
          aria-busy={refreshing}
          aria-disabled={refreshing}
          onClick={() => {
            if (!refreshing) void refreshAll();
          }}
        >
          <RefreshCw size={16} aria-hidden="true" className={refreshing ? styles.spin : undefined} />
          <span className={styles.toolText}>Refresh</span>
          <span className="visually-hidden"> feeds</span>
        </button>
        {/* aria-disabled keeps focus here after the click empties the count
            (a disabled button would send it to <body>); markAllRead
            ignores the click when there is nothing unread */}
        <button type="button" className={styles.toolButton} aria-disabled={scope.unread === 0} onClick={markAllRead}>
          <CheckCheck size={16} aria-hidden="true" />
          {/* Name: "Mark all read in Frontend": it starts with the visible
              words, so voice users can say what they see (WCAG 2.5.3) */}
          <span className={styles.toolText}>Mark all read</span>
          <span className="visually-hidden"> in {scope.title}</span>
        </button>
      </ListToolbar>

      {failing && <FeedErrorNotice feed={failing} now={now} onRetry={() => void retryFeed(failing.id)} />}

      <div aria-busy={loading}>
        {loading ? (
          <>
            <p className={styles.progress}>
              {state.status === 'ready'
                ? `Loading feeds… ${scope.feeds.length - pending} of ${scope.feeds.length}`
                : 'Opening your library…'}
            </p>
            <SkeletonRows layout={prefs.layout} />
          </>
        ) : scope.missing ? (
          <EmptyState icon={SearchX} title={`This ${filter.kind} doesn't exist`} action={<Link to="/app">Go to All Items</Link>}>
            It may have been removed.
          </EmptyState>
        ) : scope.feeds.length === 0 && filter.kind === 'all' ? (
          <EmptyState
            icon={Rss}
            title="Your front page is empty"
            action={
              <div className={styles.emptyActions}>
                <Link to="/app/feeds#add" className={styles.toolButton}>
                  Add a feed
                </Link>
                <button type="button" className={styles.toolButton} aria-busy={restoring} onClick={() => void restoreSamples()}>
                  {restoring ? 'Restoring…' : 'Restore the 19 sample feeds'}
                </button>
              </div>
            }
          >
            Add a feed by its address, or bring back the curated sample feeds.
          </EmptyState>
        ) : scope.feeds.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title={`No feeds in ${scope.title} yet`}
            action={<Link to="/app/feeds#add">Add a feed in Manage feeds</Link>}
          >
            Feeds you add to this category will show up here.
          </EmptyState>
        ) : items.length === 0 ? (
          <EmptyState icon={Inbox} title="No articles yet">
            New articles from {filter.kind === 'feed' ? scope.title : 'these feeds'} will appear here.
          </EmptyState>
        ) : (
          <>
            <ItemList
              groups={groups}
              layout={prefs.layout}
              feeds={state.feeds}
              categories={state.categories}
              readIds={state.readIds}
              bookmarks={state.bookmarks}
              showCategory={filter.kind === 'all'}
              now={now}
              onOpen={openItem}
              onToggleRead={toggleRead}
              onToggleSaved={toggleSaved}
            />
            {hasMore && (
              <div ref={sentinelRef} className={styles.more}>
                <button type="button" className={styles.moreButton} onClick={showMore}>
                  Load more
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Why a feed fails, in plain words, whether it retries by itself, and a Retry button. */
function FeedErrorNotice({ feed, now, onRetry }: { feed: Feed; now: number; onRetry: () => void }) {
  const error = feed.lastError;
  const dead = looksDead(feed);
  return (
    <div className={styles.notice}>
      <AlertTriangle size={20} aria-hidden="true" className={styles.noticeIcon} />
      <div className={styles.noticeBody}>
        <p className={styles.noticeTitle}>{dead ? 'Feed looks dead. Check the address or remove it.' : (error?.message ?? 'The last fetch failed.')}</p>
        <p className={styles.noticeText}>
          {error?.temporary
            ? feed.nextRetryAt
              ? 'This is usually temporary: it retries by itself.'
              : 'This is usually temporary, but it kept failing. Try again later.'
            : "This won't fix itself: check the address."}
          {feed.lastSuccessAt && <> Last success {formatRelativeTime(feed.lastSuccessAt, now)}.</>}
        </p>
      </div>
      <button type="button" className={styles.toolButton} onClick={onRetry}>
        Retry now
      </button>
    </div>
  );
}
