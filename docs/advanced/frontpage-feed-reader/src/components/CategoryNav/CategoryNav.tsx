import { ChevronRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import { NavLink } from 'react-router';
import { CountBadge, UnreadText } from '@/components/CountBadge/CountBadge.tsx';
import { FeedIcon } from '@/components/FeedIcon/FeedIcon.tsx';
import { HealthBadge } from '@/components/HealthBadge/HealthBadge.tsx';
import { usePrefs } from '@/hooks/usePrefs.ts';
import { healthLabel } from '@/lib/fetch-status.ts';
import { feedTitle, UNCATEGORIZED, type UnreadCounts } from '@/lib/library.ts';
import type { Category, Feed, FeedHealth } from '@/lib/types.ts';
import styles from './CategoryNav.module.scss';

interface CategoryNavProps {
  categories: Category[];
  feeds: Feed[];
  counts: UnreadCounts;
  health: Record<string, { health: FeedHealth; newest: string | null }>;
  now: number;
  onNavigate?: () => void;
}

interface Group {
  id: string;
  name: string;
  colorIndex: number | null;
  feeds: Feed[];
  unread: number;
}

/**
 * Categories with their feeds. Each category is a disclosure: a button that
 * shows/hides its feed list (aria-expanded + aria-controls), next to a link
 * that opens the category. Two controls, two jobs: no "click the name to
 * expand AND navigate" ambiguity.
 */
export function CategoryNav({ categories, feeds, counts, health, now, onNavigate }: CategoryNavProps) {
  const { prefs, dispatch } = usePrefs();

  const byTitle = (a: Feed, b: Feed) => feedTitle(a).localeCompare(feedTitle(b));
  const groups: Group[] = categories.map((c) => ({
    id: c.id,
    name: c.name,
    colorIndex: c.colorIndex,
    feeds: feeds.filter((f) => f.categoryId === c.id).sort(byTitle),
    unread: counts.byCategory[c.id] ?? 0,
  }));
  const loose = feeds.filter((f) => f.categoryId === null).sort(byTitle);
  // "Uncategorized" only exists while some feed has no category
  if (loose.length > 0) {
    groups.push({ id: UNCATEGORIZED, name: 'Uncategorized', colorIndex: null, feeds: loose, unread: counts.uncategorized });
  }

  return (
    <ul role="list" className={styles.categories}>
      {groups.map((group) => {
        const expanded = !prefs.collapsedCategories.includes(group.id);
        const listId = `category-feeds-${group.id}`;
        const dot = { '--dot': group.colorIndex === null ? 'var(--color-text-tertiary)' : `var(--cat-${group.colorIndex})` } as CSSProperties;
        return (
          <li key={group.id}>
            <div className={styles.row}>
              <button
                type="button"
                className={styles.toggle}
                aria-expanded={expanded}
                aria-controls={listId}
                aria-label={`${group.name} feeds`}
                onClick={() => dispatch({ type: 'categoryToggled', id: group.id })}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
              <NavLink to={`/app/category/${group.id}`} className={styles.link} style={dot} onClick={onNavigate}>
                <span className={styles.dot} aria-hidden="true" />
                <span className={styles.name}>{group.name}</span>
                <UnreadText count={group.unread} />
                <CountBadge count={group.unread} />
              </NavLink>
            </div>
            <ul role="list" id={listId} className={styles.feeds} hidden={!expanded}>
              {group.feeds.map((feed) => {
                const unread = counts.byFeed[feed.id] ?? 0;
                const status = health[feed.id];
                return (
                  <li key={feed.id}>
                    <NavLink to={`/app/feed/${feed.id}`} className={styles.link} onClick={onNavigate}>
                      <FeedIcon title={feedTitle(feed)} iconUrl={feed.iconUrl} />
                      <span className={styles.name}>{feedTitle(feed)}</span>
                      {/* Only when something is wrong: a healthy list stays quiet */}
                      {status && status.health !== 'active' && (
                        <HealthBadge compact health={status.health} label={healthLabel(feed, status.health, status.newest, now)} />
                      )}
                      <UnreadText count={unread} />
                      <CountBadge count={unread} />
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
