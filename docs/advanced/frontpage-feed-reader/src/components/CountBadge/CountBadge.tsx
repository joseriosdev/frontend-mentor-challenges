import { formatCount } from '@/lib/format.ts';
import styles from './CountBadge.module.scss';

/**
 * The visible unread count ("14", "99+", nothing for 0). Hidden from screen
 * readers: the link around it says the exact number in words ("14 unread").
 */
export function CountBadge({ count }: { count: number }) {
  const text = formatCount(count);
  if (!text) return null;
  return (
    <span className={styles.badge} aria-hidden="true">
      {text}
    </span>
  );
}

/** The words that go with a CountBadge, for the link's accessible name. */
export function UnreadText({ count }: { count: number }) {
  return count > 0 ? <span className="visually-hidden">, {count} unread</span> : null;
}
