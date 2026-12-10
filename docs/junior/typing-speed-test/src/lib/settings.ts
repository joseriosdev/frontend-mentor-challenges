import type { Difficulty, Mode } from '../types'

export interface Option<T extends string> {
  value: T
  label: string
}

export const DIFFICULTY_OPTIONS: Option<Difficulty>[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
]

export const MODE_OPTIONS: Option<Mode>[] = [
  { value: 'timed', label: 'Timed (60s)' },
  { value: 'passage', label: 'Passage' },
]

/** First load, as in the designs. */
export const DEFAULT_DIFFICULTY: Difficulty = 'hard'
export const DEFAULT_MODE: Mode = 'timed'
