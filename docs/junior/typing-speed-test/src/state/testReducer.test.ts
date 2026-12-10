// Unit tests for state/testReducer.ts. Run with `npm test` (watch) or `npm run test:run`.
//
// A reducer test is always: build a state → dispatch one action → check the new state.
// Because the reducer is pure (time and passages arrive inside the action), no
// fake timers or mocks are needed: `now` is just a number we pick.
import { describe, expect, it } from 'vitest'
import { TIMED_DURATION_MS, type Passage } from '../types'
import { createInitialState, testReducer, type TestState } from './testReducer'

// ── Fixtures ────────────────────────────────────────────────────────────────
// Short, predictable passages: easier to reason about than real data.json text.
const PASSAGE: Passage = { id: 'p1', text: 'abc' }
const OTHER: Passage = { id: 'p2', text: 'xyz' }
const T0 = 1_000 // fake Date.now() at START

/** A fresh idle test. */
function idle(): TestState {
  return createInitialState('easy', 'timed', PASSAGE)
}

/** A running test started at T0, with optional overrides (e.g. typed text). */
function running(overrides: Partial<TestState> = {}): TestState {
  return { ...idle(), status: 'running', startedAt: T0, ...overrides }
}

/** Dispatches several TYPE_CHAR actions in a row, 100 ms apart. */
function typeAll(state: TestState, chars: string): TestState {
  return [...chars].reduce(
    (s, char, i) => testReducer(s, { type: 'TYPE_CHAR', char, now: T0 + (i + 1) * 100 }),
    state,
  )
}

// ── Tests ───────────────────────────────────────────────────────────────────
describe('START', () => {
  it('moves idle → running and records startedAt', () => {
    const next = testReducer(idle(), { type: 'START', now: T0 })
    expect(next.status).toBe('running')
    expect(next.startedAt).toBe(T0)
  })

  it('is ignored when already running (startedAt is not reset)', () => {
    const state = running()
    const next = testReducer(state, { type: 'START', now: T0 + 5_000 })
    expect(next.startedAt).toBe(T0)
  })

  it('is ignored when finished', () => {
    const state = running({ status: 'finished' })
    expect(testReducer(state, { type: 'START', now: T0 }).status).toBe('finished')
  })
})

describe('TYPE_CHAR', () => {
  it('appends a correct char and counts the keystroke, no error', () => {
    const next = testReducer(running(), { type: 'TYPE_CHAR', char: 'a', now: T0 + 100 })
    expect(next.typed).toBe('a')
    expect(next.totalKeystrokes).toBe(1)
    expect(next.errorKeystrokes).toBe(0)
  })

  it('appends a wrong char too, and counts it as an error', () => {
    const next = testReducer(running(), { type: 'TYPE_CHAR', char: 'z', now: T0 + 100 })
    expect(next.typed).toBe('z')
    expect(next.totalKeystrokes).toBe(1)
    expect(next.errorKeystrokes).toBe(1)
  })

  it('compares against the passage char at index typed.length', () => {
    // 'a' typed, next expected char is 'b'
    const next = testReducer(running({ typed: 'a' }), { type: 'TYPE_CHAR', char: 'b', now: T0 + 100 })
    expect(next.errorKeystrokes).toBe(0)
  })

  it('treats a mistyped space as an error like any other char', () => {
    const state = running({ passage: { id: 'sp', text: 'a b' }, typed: 'a' })
    const next = testReducer(state, { type: 'TYPE_CHAR', char: 'x', now: T0 + 100 })
    expect(next.errorKeystrokes).toBe(1)
  })

  it('is ignored while idle', () => {
    const state = idle()
    expect(testReducer(state, { type: 'TYPE_CHAR', char: 'a', now: T0 })).toEqual(state)
  })

  it('finishes the test on the last char and freezes elapsedMs', () => {
    const next = typeAll(running(), 'abc') // last char at T0 + 300
    expect(next.status).toBe('finished')
    expect(next.elapsedMs).toBe(300)
  })

  it('finishes on the last char even if some chars were wrong', () => {
    expect(typeAll(running(), 'xbc').status).toBe('finished')
  })

  it('finishes in Passage mode too', () => {
    expect(typeAll(running({ mode: 'passage' }), 'abc').status).toBe('finished')
  })

  it('ignores typing past the end of the passage', () => {
    const done = typeAll(running(), 'abc')
    const next = testReducer(done, { type: 'TYPE_CHAR', char: 'd', now: T0 + 999 })
    expect(next.typed).toBe('abc')
    expect(next.totalKeystrokes).toBe(3)
  })
})

describe('BACKSPACE', () => {
  it('removes the last char', () => {
    const next = testReducer(running({ typed: 'ab' }), { type: 'BACKSPACE', count: 1 })
    expect(next.typed).toBe('a')
  })

  it('removes several chars at once (Ctrl+Backspace)', () => {
    const next = testReducer(running({ typed: 'ab' }), { type: 'BACKSPACE', count: 2 })
    expect(next.typed).toBe('')
  })

  it('never goes below zero chars', () => {
    const next = testReducer(running({ typed: 'a' }), { type: 'BACKSPACE', count: 5 })
    expect(next.typed).toBe('')
  })

  it('does NOT reduce errorKeystrokes: fixed errors still count', () => {
    const afterError = testReducer(running(), { type: 'TYPE_CHAR', char: 'z', now: T0 + 100 })
    const fixed = testReducer(afterError, { type: 'BACKSPACE', count: 1 })
    expect(fixed.typed).toBe('')
    expect(fixed.errorKeystrokes).toBe(1)
    expect(fixed.totalKeystrokes).toBe(1) // Backspace is not a keystroke
  })

  it('is ignored while idle', () => {
    const state = idle()
    expect(testReducer(state, { type: 'BACKSPACE', count: 1 })).toEqual(state)
  })
})

describe('TICK', () => {
  it('updates elapsedMs from startedAt', () => {
    const next = testReducer(running(), { type: 'TICK', now: T0 + 2_500 })
    expect(next.elapsedMs).toBe(2_500)
    expect(next.status).toBe('running')
  })

  it('finishes a Timed test at the time limit and clamps elapsedMs', () => {
    // A late tick (setInterval is not exact) must not report more than 60 s.
    const next = testReducer(running(), { type: 'TICK', now: T0 + TIMED_DURATION_MS + 180 })
    expect(next.status).toBe('finished')
    expect(next.elapsedMs).toBe(TIMED_DURATION_MS)
  })

  it('finishes exactly at the limit, not one tick later', () => {
    const next = testReducer(running(), { type: 'TICK', now: T0 + TIMED_DURATION_MS })
    expect(next.status).toBe('finished')
  })

  it('has no limit in Passage mode', () => {
    const next = testReducer(running({ mode: 'passage' }), { type: 'TICK', now: T0 + 5 * 60_000 })
    expect(next.status).toBe('running')
    expect(next.elapsedMs).toBe(5 * 60_000)
  })

  it('is ignored while idle', () => {
    const state = idle()
    expect(testReducer(state, { type: 'TICK', now: T0 })).toEqual(state)
  })

  it('is ignored once finished (stats stay frozen)', () => {
    const done = typeAll(running(), 'abc')
    expect(testReducer(done, { type: 'TICK', now: T0 + 10_000 }).elapsedMs).toBe(done.elapsedMs)
  })
})

describe('FINISH', () => {
  it('moves running → finished', () => {
    expect(testReducer(running(), { type: 'FINISH' }).status).toBe('finished')
  })

  it('is ignored while idle', () => {
    expect(testReducer(idle(), { type: 'FINISH' }).status).toBe('idle')
  })
})

describe('reset actions', () => {
  // A test that has progress, so we can see everything being wiped.
  const midTest = () => running({ typed: 'ax', totalKeystrokes: 4, errorKeystrokes: 2, elapsedMs: 3_000 })

  it('RESTART gives a fresh idle test with the new passage, same settings', () => {
    const next = testReducer(midTest(), { type: 'RESTART', passage: OTHER })
    expect(next).toEqual(createInitialState('easy', 'timed', OTHER))
  })

  it('RESTART also works from the results screen', () => {
    const done = typeAll(running(), 'abc')
    expect(testReducer(done, { type: 'RESTART', passage: OTHER }).status).toBe('idle')
  })

  it('SET_DIFFICULTY resets and keeps the mode', () => {
    const next = testReducer(midTest(), { type: 'SET_DIFFICULTY', difficulty: 'hard', passage: OTHER })
    expect(next).toEqual(createInitialState('hard', 'timed', OTHER))
  })

  it('SET_MODE resets and keeps the difficulty', () => {
    const next = testReducer(midTest(), { type: 'SET_MODE', mode: 'passage', passage: OTHER })
    expect(next).toEqual(createInitialState('easy', 'passage', OTHER))
  })
})

describe('purity', () => {
  it('never mutates the state it receives', () => {
    // Object.freeze makes any `state.x = …` inside the reducer throw (ESM is strict mode).
    const state = Object.freeze(running({ typed: 'a' }))
    expect(() => {
      testReducer(state, { type: 'TYPE_CHAR', char: 'b', now: T0 + 100 })
      testReducer(state, { type: 'BACKSPACE', count: 1 })
      testReducer(state, { type: 'TICK', now: T0 + 100 })
      testReducer(state, { type: 'FINISH' })
    }).not.toThrow()
    expect(state.typed).toBe('a')
  })

  it('returns a new object when something changes', () => {
    const state = running()
    expect(testReducer(state, { type: 'TICK', now: T0 + 100 })).not.toBe(state)
  })
})
