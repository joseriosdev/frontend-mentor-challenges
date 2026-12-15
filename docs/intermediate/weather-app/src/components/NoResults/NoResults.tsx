import styles from './NoResults.module.scss'

/** Replaces the results grid after a search with no match; App's status region announces it. */
export function NoResults() {
  return <p className={styles.message}>No search result found!</p>
}
