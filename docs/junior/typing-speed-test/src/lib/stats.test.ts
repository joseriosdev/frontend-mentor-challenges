// Unit tests for lib/stats.ts. Run them with `npm test` (watch mode) or `npm run test:run` (once).
//
// Anatomy:
//   describe(name, fn)  groups related tests
//   it(name, fn)        one test case; its name should read like a sentence
//   expect(x).toBe(y)   an assertion: the test fails if x !== y
//
// Every test follows Arrange → Act → Assert. With pure functions, Arrange is
// just the arguments, so most tests fit on one line.
import { describe, expect, it } from 'vitest'
import { calcAccuracy, calcWpm } from './stats'

describe('stats', () => {
  it('calcWpm counts 5 chars as a word and shows 0 during the first second', () => {
    expect(calcWpm(250, 60_000)).toBe(50) // 50 words in 1 minute
    expect(calcWpm(250, 30_000)).toBe(100) // same words in half the time
    expect(calcWpm(10, 0)).toBe(0) // no Infinity / NaN
    expect(calcWpm(10, 500)).toBe(0) // one lucky char would read as a huge WPM
  })

  it('calcAccuracy is 100 before any keystroke and subtracts errors after', () => {
    expect(calcAccuracy(0, 0)).toBe(100)
    expect(calcAccuracy(10, 2)).toBe(80)
    expect(calcAccuracy(3, 1)).toBe(67) // rounded
  })
})
