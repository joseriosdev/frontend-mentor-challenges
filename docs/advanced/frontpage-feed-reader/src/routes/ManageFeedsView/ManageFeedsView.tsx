import { RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useOutletContext } from 'react-router';
import { AddFeedForm } from '@/components/AddFeedForm/AddFeedForm.tsx';
import { CategoryManager } from '@/components/CategoryManager/CategoryManager.tsx';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog.tsx';
import { FeedRow } from '@/components/FeedRow/FeedRow.tsx';
import { useAnnounce } from '@/hooks/useAnnounce.ts';
import type { FeedRefresh } from '@/hooks/useFeedRefresh.ts';
import { useLibrary } from '@/hooks/useLibrary.ts';
import { useNow } from '@/hooks/useNow.ts';
import { feedHealth, healthLabel } from '@/lib/fetch-status.ts';
import { formatRelativeTime } from '@/lib/format.ts';
import { feedTitle, healthSummary, newestItemDates, type LibraryState } from '@/lib/library.ts';
import type { Feed } from '@/lib/types.ts';
import styles from './ManageFeedsView.module.scss';

const editButtonId = (feedId: string) => `edit-feed-${feedId}`;

interface FeedGroup {
  id: string;
  name: string;
  feeds: Feed[];
}

/** Feeds by category, in the sidebar's order; Uncategorized last, only if used. */
function groupFeeds(state: LibraryState): FeedGroup[] {
  const byTitle = (a: Feed, b: Feed) => feedTitle(a).localeCompare(feedTitle(b));
  const feeds = Object.values(state.feeds);
  const groups = state.categories.map((c) => ({
    id: c.id,
    name: c.name,
    feeds: feeds.filter((f) => f.categoryId === c.id).sort(byTitle),
  }));
  const loose = feeds.filter((f) => f.categoryId === null).sort(byTitle);
  if (loose.length) groups.push({ id: 'uncategorized', name: 'Uncategorized', feeds: loose });
  return groups.filter((g) => g.feeds.length > 0);
}

/** Item and unread counts per feed, in one pass over the items. */
function countItems(state: LibraryState): Record<string, { items: number; unread: number }> {
  const counts: Record<string, { items: number; unread: number }> = {};
  for (const item of Object.values(state.items)) {
    const c = (counts[item.feedId] ??= { items: 0, unread: 0 });
    c.items++;
    if (!state.readIds.has(item.id)) c.unread++;
  }
  return counts;
}

/**
 * Manage feeds: add a feed, look after the ones you follow, organize the
 * categories. Each <section> is labelled by its h2, so it is a region
 * landmark too: heading and landmark navigation both jump between them.
 */
export function ManageFeedsView() {
  const location = useLocation();
  const { state, actions } = useLibrary();
  const { refreshAll, retryFeed } = useOutletContext<FeedRefresh>();
  const announce = useAnnounce();
  const now = useNow();
  const urlInput = useRef<HTMLInputElement>(null);
  const feedsHeading = useRef<HTMLHeadingElement>(null);
  const categoriesHeading = useRef<HTMLHeadingElement>(null);
  // The feed stays after closing, so the dialog keeps its text while it fades out
  const [removing, setRemoving] = useState<Feed | null>(null);
  const [removeOpen, setRemoveOpen] = useState(false);
  // After Save: focus that feed's Edit button wherever its row is now (a new
  // category remounts the row in another group). The object is new each time,
  // so saving the same feed twice still runs the effect.
  const [savedFeed, setSavedFeed] = useState<{ id: string } | null>(null);
  useEffect(() => {
    if (savedFeed) document.getElementById(editButtonId(savedFeed.id))?.focus();
  }, [savedFeed]);

  // #/app/feeds#add (the top bar's "+"): straight to the URL field. Keyed on
  // location.key, so pressing "+" again while already here focuses it again.
  useEffect(() => {
    if (location.hash !== '#add') return;
    const input = urlInput.current;
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ block: 'center' });
  }, [location.hash, location.key]);

  const groups = useMemo(() => groupFeeds(state), [state]);
  const counts = useMemo(() => countItems(state), [state]);
  const newest = useMemo(() => newestItemDates(state), [state]);
  const summary = useMemo(() => healthSummary(state, now), [state, now]);
  const fetching = Object.keys(state.fetching).length;
  const lastRefreshed = Object.values(state.feeds).reduce<string | null>(
    (latest, f) => (f.lastFetchedAt && (!latest || f.lastFetchedAt > latest) ? f.lastFetchedAt : latest),
    null,
  );

  function closeRemoveDialog(confirmed: boolean) {
    const feed = removing;
    setRemoveOpen(false);
    if (!confirmed || !feed) return; // Cancel/Escape: the browser returns focus to "Remove"
    actions.removeFeed(feed.id);
    announce(`Removed ${feedTitle(feed)}`);
    // The "Remove" button that opened the dialog is gone with its row
    feedsHeading.current?.focus();
  }

  const removingCount = removing ? (counts[removing.id]?.items ?? 0) : 0;

  return (
    <div className={styles.page}>
      <title>Manage feeds · Frontpage</title>
      <header className={styles.header}>
        <h1 tabIndex={-1} className={styles.title}>
          Manage feeds
        </h1>
        <div className={styles.dashboard}>
          <p className={styles.summary}>
            {summary.active} active · {summary.stale} stale · {summary.error} {summary.error === 1 ? 'error' : 'errors'}
            {fetching > 0
              ? ' · refreshing…'
              : lastRefreshed && ` · last refreshed ${formatRelativeTime(lastRefreshed, now)}`}
          </p>
          <button
            type="button"
            className={styles.button}
            aria-busy={fetching > 0}
            aria-disabled={fetching > 0}
            onClick={() => {
              if (fetching === 0) void refreshAll();
            }}
          >
            <RefreshCw size={16} aria-hidden="true" className={fetching > 0 ? styles.spin : undefined} />
            Refresh all
          </button>
        </div>
      </header>

      <section id="add" className={styles.section} aria-labelledby="add-feed-heading">
        <h2 id="add-feed-heading" className={styles.heading}>
          Add a feed
        </h2>
        <AddFeedForm inputRef={urlInput} />
      </section>

      <section className={styles.section} aria-labelledby="your-feeds-heading">
        <h2 id="your-feeds-heading" ref={feedsHeading} tabIndex={-1} className={styles.heading}>
          Your feeds ({Object.keys(state.feeds).length})
        </h2>
        {groups.length === 0 && <p className={styles.empty}>You don't follow any feeds yet. Add one above.</p>}
        {groups.map((group) => (
          <div key={group.id} className={styles.group}>
            <h3 className={styles.groupHeading}>{group.name}</h3>
            <ul role="list" className={styles.feedList}>
              {group.feeds.map((feed) => {
                const newestDate = newest[feed.id] ?? null;
                const health = feedHealth(feed, newestDate, now);
                return (
                  <FeedRow
                    key={feed.id}
                    feed={feed}
                    categories={state.categories}
                    health={health}
                    healthText={healthLabel(feed, health, newestDate, now)}
                    itemCount={counts[feed.id]?.items ?? 0}
                    unread={counts[feed.id]?.unread ?? 0}
                    fetching={!!state.fetching[feed.id]}
                    now={now}
                    editButtonId={editButtonId(feed.id)}
                    onSave={(patch) => {
                      actions.editFeed(feed, patch);
                      setSavedFeed({ id: feed.id });
                      announce(`Saved ${patch.customTitle || feed.title}`);
                    }}
                    onRetry={() => void retryFeed(feed.id)}
                    onRemove={() => {
                      setRemoving(feed);
                      setRemoveOpen(true);
                    }}
                  />
                );
              })}
            </ul>
          </div>
        ))}
      </section>

      <section className={styles.section} aria-labelledby="categories-heading">
        <h2 id="categories-heading" ref={categoriesHeading} tabIndex={-1} className={styles.heading}>
          Categories
        </h2>
        <CategoryManager headingRef={categoriesHeading} />
      </section>

      <ConfirmDialog
        open={removeOpen}
        title={removing ? `Remove ${feedTitle(removing)}?` : ''}
        confirmLabel="Remove feed"
        onClose={closeRemoveDialog}
      >
        Its {removingCount} {removingCount === 1 ? 'item' : 'items'} and read history will be deleted. Saved articles
        stay in Saved.
      </ConfirmDialog>
    </div>
  );
}
