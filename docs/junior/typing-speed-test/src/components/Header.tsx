import logoLarge from '../assets/images/logo-large.svg'
import logoSmall from '../assets/images/logo-small.svg'
import trophy from '../assets/images/icon-personal-best.svg'
import styles from './Header.module.css'

interface HeaderProps {
  personalBest: number | null
}

export function Header({ personalBest }: HeaderProps) {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>
        {/* The browser picks the source from the media query: no JS, and only one image is downloaded. */}
        <picture>
          <source media="(min-width: 64rem)" srcSet={logoLarge} width={267} height={40} />
          <img src={logoSmall} width={32} height={32} alt="Typing Speed Test" />
        </picture>
      </h1>

      <p className={styles.best}>
        <img src={trophy} width={21} height={18} alt="" />
        <span className={styles.label}>
          <span className={styles.labelLong}>Personal best</span>
          <span className={styles.labelShort}>Best</span>:
        </span>{' '}
        <span className={styles.value}>{personalBest ?? 0} WPM</span>
      </p>
    </header>
  )
}
