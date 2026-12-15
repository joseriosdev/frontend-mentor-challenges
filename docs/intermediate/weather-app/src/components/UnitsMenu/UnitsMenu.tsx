import iconDropdown from '@/assets/images/icon-dropdown.svg'
import iconUnits from '@/assets/images/icon-units.svg'
import styles from './UnitsMenu.module.scss'

export function UnitsMenu() {
  return (
    <div className={styles.root}>
      <button type="button" className={styles.trigger}>
        <img src={iconUnits} alt="" className={styles.unitsIcon} />
        Units
        <img src={iconDropdown} alt="" className={styles.chevron} />
      </button>
    </div>
  )
}
