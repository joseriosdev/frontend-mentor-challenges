import { TIMED_DURATION_MS, type Difficulty, type Mode, type PassageData, type Status } from '../types'

// ─────────────────────────────────────────────────────────────────────────────
// The state and action TYPES and createInitialState() are the contract the UI
// relies on: keep their shape.
//
// Rule: the reducer is PURE. No Date.now(), no Math.random(), no localStorage.
// Anything impure arrives in the action instead: `now` timestamps, and the next
// `passage` (App picks it with lib/passages.ts before dispatching).
// Return a NEW object when something changes ({ ...state, typed: ... }), never
// mutate `state`.
// ─────────────────────────────────────────────────────────────────────────────

export interface TestState {
  difficulty: Difficulty
  mode: Mode
  passage: PassageData
  status: Status
  /** What the user has typed so far, right or wrong, character by character. */
  typed: string
  /** Every printable key accepted, Backspace not included. */
  totalKeystrokes: number
  /** Keystrokes that did not match the passage. Never goes down. */
  errorKeystrokes: number
  /** Date.now() at START, null while idle. */
  startedAt: number | null
  /** now - startedAt, refreshed on every TICK (and on the final keystroke). */
  elapsedMs: number
}

export type TestAction =
  | { type: 'SET_DIFFICULTY'; difficulty: Difficulty; passage: PassageData }
  | { type: 'SET_MODE'; mode: Mode; passage: PassageData }
  | { type: 'START'; now: number }
  /** Usually one char; several after a fast mobile burst. */
  | { type: 'TYPE_CHARS'; chars: string; now: number }
  | { type: 'BACKSPACE'; count: number }
  | { type: 'TICK'; now: number }
  | { type: 'FINISH' }
  | { type: 'RESTART'; passage: PassageData }

export function createInitialState(difficulty: Difficulty, mode: Mode, passage: PassageData): TestState {
  return {
    difficulty,
    mode,
    passage,
    status: 'idle',
    typed: '',
    totalKeystrokes: 0,
    errorKeystrokes: 0,
    startedAt: null,
    elapsedMs: 0,
  }
}

export function testReducer(state: TestState, action: TestAction): TestState {
  switch (action.type) {
    // ── Reset actions: a fresh idle test. createInitialState already means "fresh".
    case 'SET_DIFFICULTY':
      return createInitialState(action.difficulty, state.mode, action.passage)
    case 'SET_MODE':
      return createInitialState(state.difficulty, action.mode, action.passage)
    case 'RESTART':
      return createInitialState(state.difficulty, state.mode, action.passage)

    case 'START':
      // App may send START twice (button + first key): only the first one counts.
      if (state.status !== 'idle') return state
      return { ...state, status: 'running', startedAt: action.now }

    case 'TYPE_CHARS': {
      const { text } = state.passage
      if (state.status !== 'running' || state.typed.length >= text.length) return state

      // One input event = one action, even when a mobile keyboard inserts a
      // whole burst at once. Chars past the end of the passage are dropped.
      const accepted = [...action.chars].slice(0, text.length - state.typed.length)
      if (accepted.length === 0) return state

      let typed = state.typed
      let errors = 0
      for (const char of accepted) {
        if (char !== text[typed.length]) errors++
        typed += char
      }
      const isLast = typed.length === text.length

      return {
        ...state,
        typed,
        totalKeystrokes: state.totalKeystrokes + accepted.length,
        errorKeystrokes: state.errorKeystrokes + errors,
        // The last char ends the test: freeze the time at this exact keystroke,
        // not at the next TICK (up to 250 ms later).
        ...(isLast && {
          status: 'finished' as const,
          elapsedMs: action.now - (state.startedAt ?? action.now),
        }),
      }
    }

    case 'BACKSPACE':
      if (state.status !== 'running') return state
      // slice(0, negative) would misbehave for count > length: clamp to 0 first.
      // errorKeystrokes is deliberately untouched: fixed errors still count.
      return { ...state, typed: state.typed.slice(0, Math.max(0, state.typed.length - action.count)) }

    case 'TICK': {
      if (state.status !== 'running') return state
      const elapsedMs = action.now - (state.startedAt ?? action.now)
      if (state.mode === 'timed' && elapsedMs >= TIMED_DURATION_MS) {
        // setInterval can fire late: clamp so results never show more than 60 s.
        return { ...state, status: 'finished', elapsedMs: TIMED_DURATION_MS }
      }
      return { ...state, elapsedMs }
    }

    case 'FINISH':
      if (state.status !== 'running') return state
      return { ...state, status: 'finished' }

    default: {
      // Exhaustiveness check: if a new action type is added to TestAction and
      // not handled above, `action` is no longer `never` and tsc fails here.
      const unhandled: never = action
      void unhandled
      return state
    }
  }
}
