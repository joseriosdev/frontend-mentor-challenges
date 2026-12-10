import { useEffect, useId, useMemo, useRef, type ChangeEvent, type KeyboardEvent, type RefObject } from 'react'
import type { Status } from '../types'
import styles from './Passage.module.css'

interface PassageProps {
  text: string
  typed: string
  status: Status
  inputRef: RefObject<HTMLInputElement | null>
  /** New characters, in order (usually one; more after a fast mobile burst). */
  onType: (chars: string) => void
  /** How many characters were deleted (Ctrl+Backspace can delete a word). */
  onBackspace: (count: number) => void
  /** Click on the passage while idle. */
  onStart: () => void
}

/** Keys that would move the caret inside the hidden input and break the diff. */
const BLOCKED_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Delete', 'Enter'])

export function Passage({ text, typed, status, inputRef, onType, onBackspace, onStart }: PassageProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const cursorRef = useRef<HTMLSpanElement>(null)
  const inputId = useId()
  const textId = useId()

  // Split once per passage, not on every keystroke. Each word keeps its start
  // index in the full text so we can look up typed[i] for every character.
  const words = useMemo(() => {
    let start = 0
    return text.split(' ').map((word) => {
      const entry = { word, start }
      start += word.length + 1 // + the space after it
      return entry
    })
  }, [text])

  // Keep the cursor's line visible when the box is height-limited (mobile).
  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const cursor = cursorRef.current
    box.scrollTop = cursor ? Math.max(0, cursor.offsetTop - cursor.offsetHeight * 2) : 0
  }, [typed.length, text])

  function charClass(i: number): string {
    if (i < typed.length) return typed[i] === text[i] ? styles.correct : styles.incorrect
    if (i === typed.length && status === 'running') return styles.cursor
    return styles.untyped
  }

  function renderChar(char: string, i: number) {
    const isCursor = i === typed.length && status === 'running'
    return (
      <span key={i} ref={isCursor ? cursorRef : undefined} className={charClass(i)}>
        {char}
      </span>
    )
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const value = e.target.value
    if (value.length > typed.length) onType(value.slice(typed.length))
    else if (value.length < typed.length) onBackspace(typed.length - value.length)
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (BLOCKED_KEYS.has(e.key)) e.preventDefault()
  }

  // If the caret moves anyway (a tap inside the input), put it back at the end.
  function keepCaretAtEnd(e: { currentTarget: HTMLInputElement }) {
    const el = e.currentTarget
    const end = el.value.length
    if (el.selectionStart !== end || el.selectionEnd !== end) el.setSelectionRange(end, end)
  }

  function handleClick() {
    if (status === 'idle') onStart()
    else if (status === 'running') inputRef.current?.focus()
  }

  return (
    <div className={styles.wrapper} onClick={handleClick}>
      <label htmlFor={inputId} className="visually-hidden">
        Type the passage here
      </label>
      <input
        ref={inputRef}
        id={inputId}
        className={styles.input}
        type="text"
        value={typed}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onSelect={keepCaretAtEnd}
        onPaste={(e) => e.preventDefault()}
        onDrop={(e) => e.preventDefault()}
        aria-describedby={textId}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="done"
      />

      {/* Read once by screen readers through aria-describedby, instead of 500 spans. */}
      <p id={textId} className="visually-hidden">
        {text}
      </p>

      <div ref={boxRef} className={status === 'idle' ? `${styles.box} ${styles.blurred}` : styles.box} aria-hidden="true">
        {words.map(({ word, start }, w) => (
          <span key={start}>
            <span className={styles.word}>{word.split('').map((char, c) => renderChar(char, start + c))}</span>
            {w < words.length - 1 && renderChar(' ', start + word.length)}
          </span>
        ))}
      </div>
    </div>
  )
}
