import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import arrow from '../assets/images/icon-down-arrow.svg'
import type { Option } from '../lib/settings'
import styles from './SettingsDropdown.module.css'

interface SettingsDropdownProps<T extends string> {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

/**
 * Mobile/tablet select. WAI-ARIA "select-only combobox"-style listbox:
 * focus moves to the <ul role="listbox">, and aria-activedescendant tells
 * screen readers which option is highlighted while the user presses arrows.
 */
export function SettingsDropdown<T extends string>({ label, options, value, onChange }: SettingsDropdownProps<T>) {
  const [open, setOpen] = useState(false)
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const [activeIndex, setActiveIndex] = useState(selectedIndex)

  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const baseId = useId()
  const listId = `${baseId}-list`
  const optionId = (i: number) => `${baseId}-opt-${i}`

  // Focus the list once it is shown (it is `hidden` until then, so not focusable).
  useEffect(() => {
    if (open) listRef.current?.focus()
  }, [open])

  // A click anywhere outside closes the menu. Opening the other dropdown
  // counts as outside, so only one is ever open.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  function openMenu(index = selectedIndex) {
    setActiveIndex(index)
    setOpen(true)
  }

  function closeMenu() {
    setOpen(false)
    triggerRef.current?.focus()
  }

  function choose(index: number) {
    onChange(options[index].value)
    closeMenu()
  }

  function onTriggerKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      openMenu()
    }
  }

  function onListKeyDown(e: KeyboardEvent<HTMLUListElement>) {
    const last = options.length - 1
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setActiveIndex((i) => Math.min(i + 1, last))
        break
      case 'ArrowUp':
        e.preventDefault()
        setActiveIndex((i) => Math.max(i - 1, 0))
        break
      case 'Home':
        e.preventDefault()
        setActiveIndex(0)
        break
      case 'End':
        e.preventDefault()
        setActiveIndex(last)
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        choose(activeIndex)
        break
      case 'Escape':
        e.preventDefault()
        closeMenu()
        break
      case 'Tab':
        // Let focus move on naturally, just close behind it.
        setOpen(false)
        break
    }
  }

  return (
    <div className={styles.dropdown} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onTriggerKeyDown}
      >
        <span className="visually-hidden">{label}: </span>
        {options[selectedIndex].label}
        <img src={arrow} width={11} height={6} alt="" />
      </button>

      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={label}
        aria-activedescendant={open ? optionId(activeIndex) : undefined}
        tabIndex={-1}
        hidden={!open}
        className={styles.menu}
        onKeyDown={onListKeyDown}
      >
        {options.map((option, i) => (
          <li
            key={option.value}
            id={optionId(i)}
            role="option"
            aria-selected={i === selectedIndex}
            className={i === activeIndex ? `${styles.option} ${styles.active}` : styles.option}
            onClick={() => choose(i)}
            onPointerMove={() => setActiveIndex(i)}
          >
            <span className={styles.radio} aria-hidden="true" />
            {option.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
