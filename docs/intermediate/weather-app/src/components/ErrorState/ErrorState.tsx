import { useEffect, useRef } from 'react'
import iconError from '@/assets/images/icon-error.svg'
import iconRetry from '@/assets/images/icon-retry.svg'
import styles from './ErrorState.module.scss'

type Props = { onRetry: () => void }

export function ErrorState({ onRetry }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null)

  // The page content was replaced: move focus to the message, so keyboard and
  // screen-reader users land on it instead of on a button that no longer exists.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <section aria-labelledby="error-title" className={styles.error}>
      <img src={iconError} alt="" width="42" height="42" className={styles.icon} />
      {/* tabIndex -1: focusable from script, not part of the Tab order */}
      <h2 id="error-title" ref={headingRef} tabIndex={-1} className={styles.title}>
        Something went wrong
      </h2>
      <p className={styles.text}>We couldn’t connect to the server (API error). Please try again in a few moments.</p>
      <button type="button" className={styles.retry} onClick={onRetry}>
        <img src={iconRetry} alt="" className={styles.retryIcon} />
        Retry
      </button>
    </section>
  )
}
