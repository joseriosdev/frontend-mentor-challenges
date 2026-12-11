import data from '../data/passages.json'
import type { Difficulty, PassageData } from '../types'

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard']

function isPassage(value: unknown): value is PassageData {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'text' in value &&
    typeof value.text === 'string' &&
    value.text.length > 0
  )
}

/**
 * Checks the JSON at runtime instead of trusting a type annotation.
 * `const x: T = data` only works if the file has the right shape today. If the
 * data file breaks later (a missing difficulty, an empty list, a typo in "text"),
 * this throws on load with a clear message, instead of failing later with
 * "cannot read properties of undefined" deep inside the UI.
 */
export function parsePassages(raw: unknown): Record<Difficulty, PassageData[]> {
  if (typeof raw !== 'object' || raw === null) throw new Error('passages.json: expected an object')
  const source = raw as Record<string, unknown>
  const result = {} as Record<Difficulty, PassageData[]>
  for (const difficulty of DIFFICULTIES) {
    const list = source[difficulty]
    if (!Array.isArray(list) || list.length === 0 || !list.every(isPassage)) {
      throw new Error(`passages.json: "${difficulty}" must be a non-empty list of { id, text }`)
    }
    result[difficulty] = list
  }
  return result
}

// Vite bundles the JSON into the JS: no passages.json file ships in dist/.
const passages = parsePassages(data)

/**
 * A random passage of the given difficulty. Pass the current passage id to
 * avoid showing the same text twice in a row (when there is another one).
 * Impure (Math.random), so it is called before dispatch, never in the reducer.
 */
export function pickPassage(difficulty: Difficulty, excludeId?: string): PassageData {
  const all = passages[difficulty]
  const pool = all.length > 1 ? all.filter((p) => p.id !== excludeId) : all
  return pool[Math.floor(Math.random() * pool.length)]
}
