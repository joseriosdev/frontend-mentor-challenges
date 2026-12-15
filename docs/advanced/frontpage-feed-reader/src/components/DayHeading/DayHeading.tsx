import styles from './DayHeading.module.scss';

/** "Today", "Yesterday", "Monday", "3 March 2026": an h2 between view h1 and item h3s. */
export function DayHeading({ id, label }: { id: string; label: string }) {
  return (
    <h2 id={id} className={styles.heading}>
      {label}
    </h2>
  );
}
