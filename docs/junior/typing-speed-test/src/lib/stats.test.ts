// Unit tests for lib/stats.ts. Run them with `npm test` (watch mode) or `npm run test:run` (once).
//
// Anatomy:
//   describe(name, fn)  groups related tests (one block per function here)
//   it(name, fn)        one test case; its name should read like a sentence
//   expect(x).toBe(y)   an assertion: the test fails if x !== y
//
// Every test follows Arrange → Act → Assert. With pure functions, Arrange is
// just the arguments, so most tests fit on one line.
import { describe, expect, it } from 'vitest'
import { calcAccuracy, calcWpm, countCorrectChars, formatTime } from './stats'

describe('countCorrectChars', () => {
  it('returns 0 when nothing is typed', () => {
    expect(countCorrectChars('', 'The sun')).toBe(0)
  })

  it('counts every char when all match', () => {
    expect(countCorrectChars('The', 'The sun')).toBe(3)
  })

  it('skips mismatched chars but keeps counting after them', () => {
    // 'T' ok, 'h' ok, 'w' ≠ 'e', ' ' ok → 3
    expect(countCorrectChars('Thw ', 'The sun')).toBe(3)
  })

  it('is case sensitive', () => {
    expect(countCorrectChars('the', 'The')).toBe(2)
  })
})

describe('calcWpm', () => {
  it('returns 0 when no time has passed (no Infinity / NaN)', () => {
    expect(calcWpm(10, 0)).toBe(0)
  })

  it('treats 5 chars as one word: 250 chars in 1 minute is 50 WPM', () => {
    expect(calcWpm(250, 60_000)).toBe(50)
  })

  it('scales with time: 250 chars in 30 s is 100 WPM', () => {
    expect(calcWpm(250, 30_000)).toBe(100)
  })

  it('rounds to a whole number', () => {
    // 52 chars in 1 min = 10.4 WPM
    expect(calcWpm(52, 60_000)).toBe(10)
  })

  it('shows 0 during the first second, even with correct chars', () => {
    expect(calcWpm(5, 500)).toBe(0)
    expect(calcWpm(5, 999)).toBe(0)
  })
})

describe('calcAccuracy', () => {
  it('is 100 before any keystroke', () => {
    expect(calcAccuracy(0, 0)).toBe(100)
  })

  it('is 100 with no errors', () => {
    expect(calcAccuracy(40, 0)).toBe(100)
  })

  it('subtracts errors from the total', () => {
    expect(calcAccuracy(40, 10)).toBe(75)
  })

  it('rounds to a whole number', () => {
    // 2/3 = 66.66… → 67
    expect(calcAccuracy(3, 1)).toBe(67)
  })
})

describe('formatTime', () => {
  // it.each runs the same test once per row: a table of input → expected.
  it.each([
    [0, '0:00'],
    [7, '0:07'],
    [46, '0:46'],
    [75, '1:15'],
  ])('formats %i seconds as %s', (seconds, expected) => {
    expect(formatTime(seconds)).toBe(expected)
  })

  it('stays a generic formatter: 60 seconds is 1:00', () => {
    // The design's '0:60' at the start of a Timed test is handled in App.tsx.
    expect(formatTime(60)).toBe('1:00')
  })
})
