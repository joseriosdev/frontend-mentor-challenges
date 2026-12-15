import type { Layout } from '@/lib/types.ts';
import listStyles from '@/components/ItemList/ItemList.module.scss';
import styles from './Skeleton.module.scss';

/**
 * Placeholders with the same box sizes as the real items of each layout, so
 * the page doesn't jump when the items arrive (no layout shift, CLS ≈ 0).
 * Hidden from screen readers: the list's aria-busy says "loading".
 */
export function SkeletonRows({ count = 6, layout = 'comfortable' }: { count?: number; layout?: Layout }) {
  const widths = Array.from({ length: count }, (_, i) => `${55 + ((i * 17) % 35)}%`);

  if (layout === 'cards') {
    return (
      <ul role="list" aria-hidden="true" className={listStyles.cards}>
        {widths.map((width, i) => (
          <li key={i} className={styles.card}>
            <span className={styles.media} />
            <span className={styles.cardBody}>
              <span className={styles.meta} />
              <span className={styles.title} style={{ width }} />
              <span className={styles.line} />
              <span className={styles.line} style={{ width: '70%' }} />
            </span>
          </li>
        ))}
      </ul>
    );
  }

  if (layout === 'compact') {
    return (
      <ul role="list" aria-hidden="true">
        {widths.map((width, i) => (
          <li key={i} className={styles.compactRow}>
            <span className={styles.line} style={{ width }} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul role="list" aria-hidden="true" className={styles.list}>
      {widths.map((width, i) => (
        <li key={i} className={styles.row}>
          <span className={styles.meta} />
          <span className={styles.title} style={{ width }} />
          <span className={styles.line} />
          <span className={styles.line} style={{ width: '70%' }} />
        </li>
      ))}
    </ul>
  );
}
