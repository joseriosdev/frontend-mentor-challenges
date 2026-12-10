import styles from './StartOverlay.module.css'

interface StartOverlayProps {
  onStart: () => void
  /** True after a restart, so keyboard users land back on the button. */
  autoFocus: boolean
}

export function StartOverlay({ onStart, autoFocus }: StartOverlayProps) {
  return (
    <div className={styles.overlay}>
      <button type="button" className={styles.button} onClick={onStart} autoFocus={autoFocus}>
        Start Typing Test
      </button>
      <p className={styles.hint}>Or click the text and start typing</p>
    </div>
  )
}
