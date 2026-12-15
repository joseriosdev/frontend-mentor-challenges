import { useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import iconDropdown from '@/assets/images/icon-dropdown.svg'
import { useDismiss } from '@/hooks/useDismiss'
import { formatWeekday } from '@/lib/dates'
import type { DailyItem } from '@/lib/types'
import styles from './DaySelect.module.scss'

type Props = {
  days: DailyItem[]
  /** ISO date of the selected day, null while loading */
  value: string | null
  onChange: (date: string) => void
  disabled?: boolean
}

/**
 * Select-only combobox (WAI-ARIA APG): focus stays on the button; aria-activedescendant
 * tells assistive tech which option is highlighted while the arrows move through the list.
 */
export function DaySelect({ days, value, onChange, disabled = false }: Props) {
  const id = useId()
  const listboxId = `${id}-listbox`
  const optionId = (i: number) => `${id}-option-${i}`

  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const selectedIndex = Math.max(0, days.findIndex((d) => d.date === value))

  useDismiss(rootRef, open, () => setOpen(false))

  function openList() {
    setActive(selectedIndex)
    setOpen(true)
  }

  function choose(index: number) {
    onChange(days[index].date)
    setOpen(false)
  }

  // Enter and Space are left to the button: it turns them into a click (Space on keyup), so
  // handling them on keydown too would run twice in browsers that still fire that click.
  // event.detail is 0 for a click made with the keyboard: it then picks the highlighted
  // option, while a mouse click on the button only closes the list (like a native <select>).
  function onClick(event: MouseEvent<HTMLButtonElement>) {
    if (!open) openList()
    else if (event.detail === 0) choose(active)
    else setOpen(false)
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const last = days.length - 1
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault() // no page scroll
        openList()
      }
      return
    }
    const moves: Record<string, () => void> = {
      ArrowDown: () => setActive((i) => Math.min(i + 1, last)),
      ArrowUp: () => setActive((i) => Math.max(i - 1, 0)),
      Home: () => setActive(0),
      End: () => setActive(last),
      Escape: () => setOpen(false),
    }
    const move = moves[event.key]
    if (move) {
      event.preventDefault()
      move()
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        type="button"
        role="combobox"
        aria-label="Day"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={open ? optionId(active) : undefined}
        className={styles.trigger}
        disabled={disabled}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        {value ? formatWeekday(value, 'long') : '–'}
        <img src={iconDropdown} alt="" className={styles.chevron} />
      </button>

      {open && (
        <ul id={listboxId} role="listbox" aria-label="Day" className={styles.panel}>
          {days.map((day, i) => (
            <li
              key={day.date}
              id={optionId(i)}
              role="option"
              aria-selected={i === selectedIndex}
              className={`${styles.option} ${i === active ? styles.active : ''}`}
              // preventDefault keeps focus on the button, which owns the keyboard
              onPointerDown={(e) => e.preventDefault()}
              onPointerMove={() => setActive(i)}
              onClick={() => choose(i)}
            >
              {formatWeekday(day.date, 'long')}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
