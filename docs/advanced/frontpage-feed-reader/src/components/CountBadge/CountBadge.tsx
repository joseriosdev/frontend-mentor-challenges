import { formatCount } from '@/lib/format.ts';
import styles from './CountBadge.module.scss';

/**
 * The visible unread count ("14", "99+", nothing for 0). Hidden from screen
 * readers: the link's aria-label says the exact number (navLabel in format.ts).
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
