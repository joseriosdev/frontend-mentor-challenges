import styles from './Skeleton.module.scss';

/**
 * Placeholder rows with the same box sizes as real Comfortable rows, so the
 * page doesn't jump when the items arrive (no layout shift, CLS ≈ 0).
 * Hidden from screen readers: the list's aria-busy says "loading".
 */
export function SkeletonRows({ count = 6 }: { count?: number }) {
  return (
    <ul role="list" aria-hidden="true" className={styles.list}>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className={styles.row}>
          <span className={styles.meta} />
          <span className={styles.title} style={{ width: `${55 + ((i * 17) % 35)}%` }} />
          <span className={styles.line} />
          <span className={styles.line} style={{ width: '70%' }} />
        </li>
      ))}
    </ul>
  );
}
