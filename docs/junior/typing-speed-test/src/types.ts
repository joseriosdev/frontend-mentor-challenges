export type Difficulty = 'easy' | 'medium' | 'hard'
export type Mode = 'timed' | 'passage'
export type Status = 'idle' | 'running' | 'finished'

export interface PassageData {
  id: string
  text: string
}

/** Which headline the results screen shows. */
export type Outcome = 'first' | 'newPb' | 'normal'

/** Numbers shown in the stats bar and on the results cards. */
export interface Stats {
  wpm: number
  accuracy: number
  correct: number
  incorrect: number
}

/** Length of a test in Timed mode. */
export const TIMED_DURATION_MS = 60_000
