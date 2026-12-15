import styles from './UnreadDot.module.scss';

/**
 * The visible unread marker. Decorative on purpose: the title link starts
 * with a visually hidden "Unread, " (see ItemRow), so the state is never
 * told by color or a dot alone.
 */
export function UnreadDot({ unread }: { unread: boolean }) {
  return <span className={styles.dot} data-unread={unread} aria-hidden="true" />;
}
