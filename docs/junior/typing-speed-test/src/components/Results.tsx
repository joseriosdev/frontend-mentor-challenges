import { useEffect, useRef } from 'react'
import completedIcon from '../assets/images/icon-completed.svg'
import newPbIcon from '../assets/images/icon-new-pb.svg'
import restartIcon from '../assets/images/icon-restart.svg'
import star1 from '../assets/images/pattern-star-1.svg'
import star2 from '../assets/images/pattern-star-2.svg'
import type { Outcome, Stats } from '../types'
import { Confetti } from './Confetti'
import styles from './Results.module.css'

/** One row per outcome. TypeScript errors if an Outcome is missing here. */
const CONTENT: Record<Outcome, { heading: string; message: string; button: string; newPb: boolean }> = {
  first: {
    heading: 'Baseline Established!',
    message: 'You’ve set the bar. Now the real challenge begins—time to beat it.',
    button: 'Beat This Score',
    newPb: false,
  },
  newPb: {
    heading: 'High Score Smashed!',
    message: 'You’re getting faster. That was incredible typing.',
    button: 'Beat This Score',
    newPb: true,
  },
  normal: {
    heading: 'Test Complete!',
    message: 'Solid run. Keep pushing to beat your high score.',
    button: 'Go Again',
    newPb: false,
  },
}

interface ResultsProps {
  outcome: Outcome
  stats: Stats
  onRestart: () => void
}

export function Results({ outcome, stats, onRestart }: ResultsProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const content = CONTENT[outcome]

  // The test area just disappeared: move focus to the news, not to <body>.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <section className={styles.results} aria-labelledby="results-heading">
      {content.newPb ? (
        <img className={styles.pbIcon} src={newPbIcon} width={80} height={80} alt="" />
      ) : (
        <>
          <span className={styles.completedIcon}>
            <img src={completedIcon} width={64} height={64} alt="" />
          </span>
          <img className={styles.star1} src={star1} width={74} height={74} alt="" />
          <img className={styles.star2} src={star2} width={32} height={32} alt="" />
        </>
      )}

      <h2 id="results-heading" ref={headingRef} tabIndex={-1} className={styles.heading}>
        {content.heading}
      </h2>
      <p className={styles.message}>{content.message}</p>

      <dl className={styles.cards}>
        <div className={styles.card}>
          <dt>WPM:</dt>
          <dd>{stats.wpm}</dd>
        </div>
        <div className={styles.card}>
          <dt>Accuracy:</dt>
          <dd className={stats.accuracy === 100 ? styles.good : styles.bad}>{stats.accuracy}%</dd>
        </div>
        <div className={styles.card}>
          <dt>Characters</dt>
          <dd>
            <span className={styles.good}>{stats.correct}</span>
            <span className="visually-hidden"> correct, </span>
            <span className={styles.slash} aria-hidden="true">
              /
            </span>
            <span className={styles.bad}>{stats.incorrect}</span>
            <span className="visually-hidden"> incorrect</span>
          </dd>
        </div>
      </dl>

      <button type="button" className={styles.button} onClick={onRestart}>
        {content.button}
        <img src={restartIcon} width={20} height={20} alt="" />
      </button>

      {content.newPb && <Confetti />}
    </section>
  )
}
