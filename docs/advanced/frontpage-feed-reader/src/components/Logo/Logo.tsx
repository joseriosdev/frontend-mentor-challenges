import styles from './Logo.module.scss';

/**
 * The Frontpage mark + wordmark. Decorative: the surrounding link carries the
 * name. `wordClassName` lets a tight spot (the mobile top bar) hide the word.
 */
export function Logo({ wordClassName }: { wordClassName?: string }) {
  return (
    <span className={styles.logo}>
      <svg className={styles.mark} viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false">
        <rect width="32" height="32" rx="8" fill="var(--color-accent)" />
        <rect x="8" y="8" width="9" height="9" rx="2" fill="var(--color-on-accent)" />
        <rect x="8" y="19" width="16" height="5" rx="2" fill="var(--color-on-accent)" opacity="0.85" />
      </svg>
      <span className={wordClassName ? `${styles.word} ${wordClassName}` : styles.word}>Frontpage</span>
    </span>
  );
}
