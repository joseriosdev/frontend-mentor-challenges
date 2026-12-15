import logo from '@/assets/images/logo.svg'
import { UnitsMenu } from '@/components/UnitsMenu/UnitsMenu'
import styles from './Header.module.scss'

export function Header() {
  return (
    <header className={styles.header}>
      <a href="./" className={styles.logoLink} aria-label="Weather Now home">
        <img src={logo} alt="" width="197" height="40" className={styles.logo} />
      </a>
      <UnitsMenu />
    </header>
  )
}
