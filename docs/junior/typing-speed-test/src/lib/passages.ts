import data from '../data/passages.json'
import type { Difficulty, Passage } from '../types'

// The JSON import is checked by TypeScript (resolveJsonModule), and Vite
// bundles it into the JS: no passages.json file ships in dist/.
const passages: Record<Difficulty, Passage[]> = data

/**
 * A random passage of the given difficulty. Pass the current passage id to
 * avoid showing the same text twice in a row (when there is another one).
 * Impure (Math.random), so it is called before dispatch, never in the reducer.
 */
export function pickPassage(difficulty: Difficulty, excludeId?: string): Passage {
  const all = passages[difficulty]
  const pool = all.length > 1 ? all.filter((p) => p.id !== excludeId) : all
  return pool[Math.floor(Math.random() * pool.length)]
}
