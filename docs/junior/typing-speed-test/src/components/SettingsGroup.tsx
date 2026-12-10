import type { Option } from '../lib/settings'
import styles from './SettingsGroup.module.css'

interface SettingsGroupProps<T extends string> {
  legend: string
  /** Radio group name: must be unique on the page. */
  name: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

/** Desktop pills: native radios, so arrow keys and screen readers work for free. */
export function SettingsGroup<T extends string>({ legend, name, options, value, onChange }: SettingsGroupProps<T>) {
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{legend}:</legend>
      <div className={styles.pills}>
        {options.map((option) => (
          <label key={option.value} className={styles.pill}>
            <input
              type="radio"
              className="visually-hidden"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
