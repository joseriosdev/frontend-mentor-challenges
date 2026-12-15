import { Accessibility, Bookmark, Inbox, Rss, Settings } from 'lucide-react';
import { useMemo } from 'react';
import { NavLink } from 'react-router';
import { CategoryNav } from '@/components/CategoryNav/CategoryNav.tsx';
import { CountBadge } from '@/components/CountBadge/CountBadge.tsx';
import { HealthSummary } from '@/components/HealthSummary/HealthSummary.tsx';
import { useLibrary } from '@/hooks/useLibrary.ts';
import { useNow } from '@/hooks/useNow.ts';
import { feedHealth } from '@/lib/fetch-status.ts';
import { navLabel } from '@/lib/format.ts';
import { healthSummary, newestItemDates, unreadCounts } from '@/lib/library.ts';
import type { FeedHealth } from '@/lib/types.ts';
import styles from './Sidebar.module.scss';

interface SidebarProps {
  id: string;
  /** Called when a link is followed: the drawer closes */
  onNavigate?: () => void;
}

/** The feeds navigation. The same component in the persistent sidebar and the drawer. */
export function Sidebar({ id, onNavigate }: SidebarProps) {
  const { state } = useLibrary();
  const now = useNow();
  const counts = useMemo(() => unreadCounts(state), [state]);
  const summary = useMemo(() => healthSummary(state, now), [state, now]);
  const feeds = useMemo(() => Object.values(state.feeds), [state.feeds]);
  const savedCount = Object.keys(state.bookmarks).length;
  const newest = useMemo(() => newestItemDates(state), [state]);
  const health = useMemo(() => {
    const byFeed: Record<string, { health: FeedHealth; newest: string | null }> = {};
    for (const feed of feeds) byFeed[feed.id] = { health: feedHealth(feed, newest[feed.id] ?? null, now), newest: newest[feed.id] ?? null };
    return byFeed;
  }, [feeds, newest, now]);

  return (
    <nav id={id} aria-label="Feeds" className={styles.sidebar}>
      <ul role="list" className={styles.main}>
        <li>
          <NavLink to="/app" end className={styles.link} aria-label={navLabel('All Items', counts.total)} onClick={onNavigate}>
            <Inbox size={18} aria-hidden="true" />
            <span>All Items</span>
            <CountBadge count={counts.total} />
          </NavLink>
        </li>
        <li>
          <NavLink
            to="/app/saved"
            className={styles.link}
            aria-label={savedCount > 0 ? `Saved, ${savedCount} ${savedCount === 1 ? 'article' : 'articles'}` : 'Saved'}
            onClick={onNavigate}
          >
            <Bookmark size={18} aria-hidden="true" />
            <span>Saved</span>
            <CountBadge count={savedCount} />
          </NavLink>
        </li>
      </ul>

      <h2 className={styles.label}>Categories</h2>
      <CategoryNav categories={state.categories} feeds={feeds} counts={counts} health={health} now={now} onNavigate={onNavigate} />

      <div className={styles.footer}>
        <HealthSummary summary={summary} fetching={Object.keys(state.fetching).length} onNavigate={onNavigate} />
        <ul role="list" className={styles.footerLinks}>
          <li>
            <NavLink to="/app/feeds" className={styles.link} onClick={onNavigate}>
              <Rss size={18} aria-hidden="true" />
              <span>Manage feeds</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/app/settings" className={styles.link} onClick={onNavigate}>
              <Settings size={18} aria-hidden="true" />
              <span>Settings</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/app/accessibility" className={styles.link} onClick={onNavigate}>
              <Accessibility size={18} aria-hidden="true" />
              <span>Accessibility</span>
            </NavLink>
          </li>
        </ul>
      </div>
    </nav>
  );
}
