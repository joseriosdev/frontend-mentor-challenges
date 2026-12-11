// Unit tests for state/testReducer.ts. Run with `npm test` (watch) or `npm run test:run`.
//
// A reducer test is always: build a state → dispatch one action → check the new state.
// Because the reducer is pure (time and passages arrive inside the action), no
// fake timers or mocks are needed: `now` is just a number we pick.
//
// The repo keeps at most 7 unit tests per project, so these cover the rules
// that are easiest to break and hardest to see by hand in the browser.
import { describe, expect, it } from 'vitest'
import { TIMED_DURATION_MS, type PassageData } from '../types'
import { createInitialState, testReducer, type TestState } from './testReducer'

// ── Fixtures ────────────────────────────────────────────────────────────────
// A short, predictable passage: easier to reason about than real data.json text.
const PASSAGE: PassageData = { id: 'p1', text: 'abc' }
const T0 = 1_000 // fake Date.now() at START

/** A running test started at T0, with optional overrides (e.g. typed text). */
function running(overrides: Partial<TestState> = {}): TestState {
  return { ...createInitialState('easy', 'timed', PASSAGE), status: 'running', startedAt: T0, ...overrides }
}

// ── Tests ───────────────────────────────────────────────────────────────────
describe('testReducer', () => {
  it('TYPE_CHARS counts wrong chars, finishes on the last one and freezes the time', () => {
    // A mobile burst: 3 chars in one action, the first one wrong, the last at T0 + 300.
    const next = testReducer(running(), { type: 'TYPE_CHARS', chars: 'xbc', now: T0 + 300 })
    expect(next.typed).toBe('xbc')
    expect(next.totalKeystrokes).toBe(3)
    expect(next.errorKeystrokes).toBe(1)
    expect(next.status).toBe('finished')
    expect(next.elapsedMs).toBe(300)
  })

  it('BACKSPACE does NOT reduce errorKeystrokes: fixed errors still count', () => {
    const afterError = testReducer(running(), { type: 'TYPE_CHARS', chars: 'z', now: T0 + 100 })
    const fixed = testReducer(afterError, { type: 'BACKSPACE', count: 1 })
    expect(fixed.typed).toBe('')
    expect(fixed.errorKeystrokes).toBe(1)
    expect(fixed.totalKeystrokes).toBe(1) // Backspace is not a keystroke
  })

  it('TICK finishes a Timed test at the limit and clamps a late tick to 60 s', () => {
    // setInterval is not exact: a tick 180 ms late must not report 60.18 s.
    const next = testReducer(running(), { type: 'TICK', now: T0 + TIMED_DURATION_MS + 180 })
    expect(next.status).toBe('finished')
    expect(next.elapsedMs).toBe(TIMED_DURATION_MS)
  })

  it('never mutates the state it receives', () => {
    // Object.freeze makes any `state.x = …` inside the reducer throw (ESM is strict mode).
    const state = Object.freeze(running({ typed: 'a' }))
    expect(() => {
      testReducer(state, { type: 'TYPE_CHARS', chars: 'b', now: T0 + 100 })
      testReducer(state, { type: 'BACKSPACE', count: 1 })
      testReducer(state, { type: 'TICK', now: T0 + 100 })
      testReducer(state, { type: 'FINISH' })
    }).not.toThrow()
    expect(state.typed).toBe('a')
  })
})
