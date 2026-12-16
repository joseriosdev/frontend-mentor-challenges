import { useEffect, useReducer, useRef, useState } from 'react'
import { Header } from './components/Header'
import { Passage } from './components/Passage'
import { RestartButton } from './components/RestartButton'
import { Results } from './components/Results'
import { SettingsDropdown } from './components/SettingsDropdown'
import { SettingsGroup } from './components/SettingsGroup'
import { StartOverlay } from './components/StartOverlay'
import { StatsBar } from './components/StatsBar'
import { usePersonalBest } from './hooks/usePersonalBest'
import { useTimer } from './hooks/useTimer'
import { pickPassage } from './lib/passages'
import { DEFAULT_DIFFICULTY, DEFAULT_MODE, DIFFICULTY_OPTIONS, MODE_OPTIONS } from './lib/settings'
import { calcAccuracy, calcWpm, countCorrectChars, formatTime } from './lib/stats'
import { createInitialState, testReducer } from './state/testReducer'
import { TIMED_DURATION_MS, type Difficulty, type Mode, type Outcome, type Stats } from './types'
import styles from './App.module.css'

export default function App() {
  // The third argument is a lazy initializer: the random pick runs once, on mount.
  const [state, dispatch] = useReducer(testReducer, DEFAULT_DIFFICULTY, (difficulty) =>
    createInitialState(difficulty, DEFAULT_MODE, pickPassage(difficulty)),
  )
  const { pb, submit } = usePersonalBest()
  // PB as it was when this test started: decides the results headline even
  // after the header PB has already been raised.
  const [pbAtStart, setPbAtStart] = useState<number | null>(pb)
  // Only after a restart should the Start button grab focus (not on first load).
  const [focusStart, setFocusStart] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const { difficulty, mode, passage, status, typed, elapsedMs } = state

  useTimer(status === 'running', (now) => dispatch({ type: 'TICK', now }))

  // ── Derived values: computed from state on every render, never stored. ──
  const correct = countCorrectChars(typed, passage.text)
  const stats: Stats = {
    wpm: calcWpm(correct, elapsedMs),
    accuracy: calcAccuracy(state.totalKeystrokes, state.errorKeystrokes),
    correct,
    incorrect: state.errorKeystrokes,
  }
  const elapsedSeconds = Math.floor(elapsedMs / 1000)
  const shownSeconds = mode === 'timed' ? Math.max(0, TIMED_DURATION_MS / 1000 - elapsedSeconds) : elapsedSeconds
  // The design shows '0:60' (not '1:00') at the start of a Timed test.
  const shownTime = mode === 'timed' && shownSeconds === 60 ? '0:60' : formatTime(shownSeconds)
  // A test with no keystrokes (Start, then the timer ran out) is not a score:
  // it must not become the baseline or the PB, or any later run "smashes" a 0.
  const isScored = state.totalKeystrokes > 0
  const outcome: Outcome = !isScored
    ? 'normal'
    : pbAtStart === null
      ? 'first'
      : stats.wpm > pbAtStart
        ? 'newPb'
        : 'normal'

  // Sync the outside world (PB + localStorage) once a scored test is over.
  const finalWpm = status === 'finished' && isScored ? stats.wpm : null
  useEffect(() => {
    if (finalWpm !== null) submit(finalWpm)
  }, [finalWpm, submit])

  // ── Event handlers ──
  function start() {
    if (status !== 'idle') return
    setPbAtStart(pb)
    dispatch({ type: 'START', now: Date.now() })
    // Focus inside the click handler: mobile browsers only open the keyboard
    // when focus happens during a user gesture.
    inputRef.current?.focus()
  }

  function handleType(chars: string) {
    const now = Date.now()
    if (status === 'idle') {
      setPbAtStart(pb)
      dispatch({ type: 'START', now })
    }
    dispatch({ type: 'TYPE_CHARS', chars, now })
  }

  function restart() {
    dispatch({ type: 'RESTART', passage: pickPassage(difficulty, passage.id) })
    setFocusStart(true)
  }

  function changeDifficulty(next: Difficulty) {
    dispatch({ type: 'SET_DIFFICULTY', difficulty: next, passage: pickPassage(next) })
    setFocusStart(false)
  }

  function changeMode(next: Mode) {
    dispatch({ type: 'SET_MODE', mode: next, passage: pickPassage(difficulty, passage.id) })
    setFocusStart(false)
  }

  // One polite live region, updated only at start and finish (not every tick).
  const announcement =
    status === 'running'
      ? 'Test started. Type the passage.'
      : status === 'finished'
        ? `Test finished: ${stats.wpm} words per minute, ${stats.accuracy}% accuracy.`
        : ''

  return (
    <div className={styles.app}>
      <Header personalBest={pb} />

      <main className={styles.main}>
        {status === 'finished' ? (
          <Results outcome={outcome} stats={stats} onRestart={restart} />
        ) : (
          <>
            <div className={styles.toolbar}>
              <div className={styles.stats}>
                <StatsBar wpm={stats.wpm} accuracy={stats.accuracy} time={shownTime} running={status === 'running'} />
              </div>

              {/* Same state, two controls: CSS shows exactly one per breakpoint. */}
              <div className={styles.pills}>
                <SettingsGroup legend="Difficulty" name="difficulty" options={DIFFICULTY_OPTIONS} value={difficulty} onChange={changeDifficulty} />
                <SettingsGroup legend="Mode" name="mode" options={MODE_OPTIONS} value={mode} onChange={changeMode} />
              </div>
              <div className={styles.dropdowns}>
                <SettingsDropdown label="Difficulty" options={DIFFICULTY_OPTIONS} value={difficulty} onChange={changeDifficulty} />
                <SettingsDropdown label="Mode" options={MODE_OPTIONS} value={mode} onChange={changeMode} />
              </div>
            </div>

            <div className={styles.passageArea}>
              <Passage
                text={passage.text}
                typed={typed}
                status={status}
                inputRef={inputRef}
                onType={handleType}
                onBackspace={(count) => dispatch({ type: 'BACKSPACE', count })}
                onStart={start}
              />
              {status === 'idle' && <StartOverlay onStart={start} autoFocus={focusStart} />}
            </div>

            {status === 'running' && (
              <div className={styles.restartRow}>
                <RestartButton onRestart={restart} />
              </div>
            )}
          </>
        )}

        <p role="status" className="visually-hidden">
          {announcement}
        </p>
      </main>

      <footer className={styles.footer}>
        Challenge by{' '}
        <a href="https://www.frontendmentor.io?ref=challenge" target="_blank" rel="noreferrer">
          Frontend Mentor
        </a>
        . Coded by{' '}
        <a href="https://joseriosdev.github.io/" target="_blank" rel="noreferrer">
          joseriosdev
        </a>{' '}
        |{' '}
        <a
          className="verse"
          href="https://www.biblegateway.com/passage/?search=John%203%3A36&version=ESV"
          target="_blank"
          rel="noreferrer"
        >
          John 3:36
          <span className="verse-tip">“Whoever believes in the Son has eternal life; whoever does not obey the Son shall not see life, but the wrath of God remains on him.”</span>
        </a>
      </footer>
    </div>
  )
}
