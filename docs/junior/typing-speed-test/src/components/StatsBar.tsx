import styles from './StatsBar.module.css'

interface StatsBarProps {
  wpm: number
  accuracy: number
  time: string
  running: boolean
}

export function StatsBar({ wpm, accuracy, time, running }: StatsBarProps) {
  const accuracyClass = running && accuracy < 100 ? styles.bad : undefined
  const timeClass = running ? styles.running : undefined

  return (
    <dl className={styles.stats}>
      <div className={styles.stat}>
        <dt>WPM:</dt>
        <dd>{wpm}</dd>
      </div>
      <div className={styles.stat}>
        <dt>Accuracy:</dt>
        <dd className={accuracyClass}>{accuracy}%</dd>
      </div>
      <div className={styles.stat}>
        <dt>Time:</dt>
        <dd className={timeClass}>{time}</dd>
      </div>
    </dl>
  )
}
