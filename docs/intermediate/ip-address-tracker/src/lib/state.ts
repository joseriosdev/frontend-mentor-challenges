import type { LookupResult, TrackerState } from './types'

/** Never shown: the first lookup replaces it before <Suspense> reveals anything. */
export const INITIAL_STATE: TrackerState = { result: { ok: false, message: '' }, lastGood: null }

/** A failed lookup keeps the last good location, so the map and pin stay where they were. */
export function nextState(prev: TrackerState, result: LookupResult): TrackerState {
  return { result, lastGood: result.ok ? result.data : prev.lastGood }
}
