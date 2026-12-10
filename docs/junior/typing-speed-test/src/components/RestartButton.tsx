import restartIcon from '../assets/images/icon-restart.svg'
import styles from './RestartButton.module.css'

interface RestartButtonProps {
  onRestart: () => void
}

export function RestartButton({ onRestart }: RestartButtonProps) {
  return (
    <button type="button" className={styles.button} onClick={onRestart}>
      Restart Test
      <img src={restartIcon} width={20} height={20} alt="" />
    </button>
  )
}
