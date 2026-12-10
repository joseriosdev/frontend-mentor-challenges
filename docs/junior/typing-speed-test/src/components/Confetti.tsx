import confetti from '../assets/images/pattern-confetti.svg'
import styles from './Confetti.module.css'

/** Decorative strip fixed to the bottom of the viewport on a new personal best. */
export function Confetti() {
  return <img className={styles.confetti} src={confetti} width={1440} height={326} alt="" aria-hidden="true" />
}
