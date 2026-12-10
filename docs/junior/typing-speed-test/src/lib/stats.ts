// Pure functions: no React, no state, no Date.now(). Same input, same output,
// which is what makes them trivial to unit test (see stats.test.ts).

/** Below this, WPM is shown as 0: one lucky char in 50 ms would read as 240 WPM. */
const MIN_ELAPSED_MS = 1_000

/**
 * How many characters of `typed` match `text` at the same index.
 * Example: countCorrectChars('Thw', 'The sun') === 2
 */
export function countCorrectChars(typed: string, text: string): number {
  let correct = 0
  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === text[i]) correct++
  }
  return correct
}

/**
 * Words per minute = (correct chars / 5) / minutes elapsed, rounded.
 * A "word" is 5 characters, the typing-test standard.
 * Returns 0 for the first second (also avoids dividing by 0 → Infinity / NaN).
 */
export function calcWpm(correctChars: number, elapsedMs: number): number {
  if (elapsedMs < MIN_ELAPSED_MS) return 0
  const minutes = elapsedMs / 60_000
  return Math.round(correctChars / 5 / minutes)
}

/**
 * Accuracy % = (total - errors) / total * 100, rounded. 100 when total is 0.
 * Errors are every wrong keystroke, even ones later fixed with Backspace.
 */
export function calcAccuracy(totalKeystrokes: number, errorKeystrokes: number): number {
  if (totalKeystrokes === 0) return 100
  return Math.round(((totalKeystrokes - errorKeystrokes) / totalKeystrokes) * 100)
}

/**
 * Formats whole seconds as M:SS. Examples: 0 → '0:00', 7 → '0:07', 75 → '1:15'.
 * Stays a generic formatter (60 → '1:00'). The design's '0:60' at the start of
 * a Timed test is a display quirk, so App.tsx handles it, not this function.
 */
export function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}
