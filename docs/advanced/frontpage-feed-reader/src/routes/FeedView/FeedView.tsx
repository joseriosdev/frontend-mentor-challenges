import { useMemo, useState } from 'react';
import { useLibrary } from '@/hooks/useLibrary.ts';
import { formatFullDate, formatRelativeTime } from '@/lib/format.ts';
import { feedTitle, unreadCounts, visibleItems } from '@/lib/library.ts';
import styles from './FeedView.module.scss';

const FIRST_VERSION_LIMIT = 100;

/**
 * T1: a plain list of every item, newest first, to prove the data layer end to
 * end (seed → proxy → parser → IndexedDB → state). T2.2 replaces it with the
 * real list: day groups, filters, layouts, paging and skeletons.
 */
export function FeedView() {
  const { state } = useLibrary();
  const [now] = useState(() => Date.now()); // fixed per visit: no re-render churn

  const items = useMemo(() => visibleItems(state, { kind: 'all' }), [state]);
  const unread = useMemo(() => unreadCounts(state).total, [state]);
  const fetching = Object.keys(state.fetching).length;
  const feedCount = Object.keys(state.feeds).length;

  return (
    <div className={styles.view}>
      <title>All items · Frontpage</title>
      <div className={styles.heading}>
        <h1 className={styles.title}>All Items</h1>
        <p className={styles.count}>{unread} unread</p>
      </div>

      <p className={styles.status} role="status">
        {state.status === 'loading'
          ? 'Loading your library…'
          : fetching > 0
            ? `Refreshing ${fetching} of ${feedCount} feeds…`
            : `${items.length} items from ${feedCount} feeds`}
      </p>

      <ul role="list" className={styles.list}>
        {items.slice(0, FIRST_VERSION_LIMIT).map((item) => {
          const feed = state.feeds[item.feedId];
          return (
            <li key={item.id} className={styles.item}>
              <p className={styles.meta}>
                <span>{feed ? feedTitle(feed) : ''}</span>
                <span aria-hidden="true"> · </span>
                <time dateTime={item.sortDate} title={formatFullDate(item.sortDate)}>
                  {formatRelativeTime(item.sortDate, now)}
                </time>
              </p>
              <h2 className={styles.itemTitle}>
                <a href={item.link} target="_blank" rel="noopener noreferrer">
                  {item.title}
                  <span className="visually-hidden"> (opens in new tab)</span>
                </a>
              </h2>
              {item.excerpt && <p className={styles.excerpt}>{item.excerpt}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
