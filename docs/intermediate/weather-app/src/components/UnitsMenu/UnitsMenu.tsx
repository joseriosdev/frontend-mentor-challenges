import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import iconCheckmark from '@/assets/images/icon-checkmark.svg'
import iconDropdown from '@/assets/images/icon-dropdown.svg'
import iconUnits from '@/assets/images/icon-units.svg'
import { useDismiss } from '@/hooks/useDismiss'
import { useUnits } from '@/hooks/useUnits'
import type { Units } from '@/lib/types'
import { isImperial, switchSystem } from '@/lib/units'
import styles from './UnitsMenu.module.scss'

// The menu's content as data: one loop renders the three groups.
type Group<K extends keyof Units> = { key: K; label: string; options: { value: Units[K]; label: string }[] }
const GROUPS: [Group<'temperature'>, Group<'windSpeed'>, Group<'precipitation'>] = [
  {
    key: 'temperature',
    label: 'Temperature',
    options: [
      { value: 'celsius', label: 'Celsius (°C)' },
      { value: 'fahrenheit', label: 'Fahrenheit (°F)' },
    ],
  },
  {
    key: 'windSpeed',
    label: 'Wind Speed',
    options: [
      { value: 'kmh', label: 'km/h' },
      { value: 'mph', label: 'mph' },
    ],
  },
  {
    key: 'precipitation',
    label: 'Precipitation',
    options: [
      { value: 'mm', label: 'Millimeters (mm)' },
      { value: 'inch', label: 'Inches (in)' },
    ],
  },
]
// Item 0 is "Switch to …"; each group's options follow. Computed once, so render stays pure.
const GROUP_STARTS = GROUPS.map((_, g) => 1 + GROUPS.slice(0, g).reduce((n, group) => n + group.options.length, 0))
const ITEM_COUNT = 1 + GROUPS.reduce((n, g) => n + g.options.length, 0) // 7

/**
 * Menu button (WAI-ARIA APG). Unlike the day selector, real focus moves into the menu:
 * roving focus over the items (tabIndex -1), arrows wrap, Home/End jump, Escape returns to the button.
 * Choosing an option keeps the menu open, so several units can be changed in a row.
 */
export function UnitsMenu() {
  const { units, setUnits } = useUnits()
  const menuId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  useDismiss(rootRef, open, (reason) => {
    setOpen(false)
    if (reason === 'escape') triggerRef.current?.focus()
  })

  // Focus follows the active item while the menu is open (DOM sync, so an effect fits).
  useEffect(() => {
    if (open) itemRefs.current[active]?.focus()
  }, [open, active])

  function openAt(index: number) {
    setActive(index)
    setOpen(true)
  }

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      openAt(0)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      openAt(ITEM_COUNT - 1)
    }
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const moves: Record<string, (i: number) => number> = {
      ArrowDown: (i) => (i + 1) % ITEM_COUNT,
      ArrowUp: (i) => (i - 1 + ITEM_COUNT) % ITEM_COUNT,
      Home: () => 0,
      End: () => ITEM_COUNT - 1,
    }
    const move = moves[event.key]
    if (move) {
      event.preventDefault()
      setActive(move)
    } else if (event.key === 'Tab') {
      setOpen(false) // focus moves on naturally
    }
  }

  const itemProps = (i: number) => ({
    ref: (el: HTMLButtonElement | null) => {
      itemRefs.current[i] = el
    },
    tabIndex: -1,
    onFocus: () => setActive(i),
  })

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? setOpen(false) : openAt(0))}
        onKeyDown={onTriggerKeyDown}
      >
        <img src={iconUnits} alt="" className={styles.unitsIcon} />
        Units
        <img src={iconDropdown} alt="" className={styles.chevron} />
      </button>

      {open && (
        <div id={menuId} role="menu" aria-label="Units" className={styles.panel} onKeyDown={onMenuKeyDown}>
          <button
            type="button"
            role="menuitem"
            className={styles.item}
            {...itemProps(0)}
            onClick={() => setUnits(switchSystem(units))}
          >
            {isImperial(units) ? 'Switch to Metric' : 'Switch to Imperial'}
          </button>

          {GROUPS.map((group, g) => (
            <Fragment key={group.key}>
              <hr className={styles.separator} />
              <div role="group" aria-labelledby={`${menuId}-${group.key}`} className={styles.group}>
                <span id={`${menuId}-${group.key}`} className={styles.groupLabel}>
                  {group.label}
                </span>
                {group.options.map((option, o) => {
                  const checked = units[group.key] === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="menuitemradio"
                      aria-checked={checked}
                      className={styles.item}
                      {...itemProps(GROUP_STARTS[g] + o)}
                      onClick={() => setUnits({ ...units, [group.key]: option.value })}
                    >
                      {option.label}
                      {checked && <img src={iconCheckmark} alt="" className={styles.check} />}
                    </button>
                  )
                })}
              </div>
            </Fragment>
          ))}
        </div>
      )}
    </div>
  )
}
