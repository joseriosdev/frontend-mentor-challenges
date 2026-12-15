import { useEffect, useState } from 'react'
import { isAbortError, searchPlaces } from '@/lib/api'
import type { Place } from '@/lib/types'

export const MIN_QUERY_LENGTH = 2
const DEBOUNCE_MS = 300

export type CitySearch = { status: 'idle' | 'loading' | 'done'; suggestions: Place[] }

/**
 * Suggestions for what the user is typing.
 * - Debounced: the request waits until typing pauses for 300 ms; every keystroke's cleanup
 *   clears the timer and aborts the request in flight, so a slow old answer can't land late.
 * - `loading` is derived, not stored: it means "the last answer is for another query". So the
 *   effect never sets state synchronously, and the list can never show a stale query's places.
 * - A failed request just gives no suggestions: errors only matter when the user submits.
 */
export function useCitySearch(query: string): CitySearch {
  const q = query.trim()
  const [answer, setAnswer] = useState<{ query: string; suggestions: Place[] } | null>(null)

  useEffect(() => {
    if (q.length < MIN_QUERY_LENGTH) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const places = await searchPlaces(q, fetch, controller.signal)
        setAnswer({ query: q, suggestions: places ?? [] })
      } catch (error) {
        if (!isAbortError(error)) setAnswer({ query: q, suggestions: [] })
      }
    }, DEBOUNCE_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [q])

  if (q.length < MIN_QUERY_LENGTH) return { status: 'idle', suggestions: [] }
  if (answer?.query !== q) return { status: 'loading', suggestions: [] }
  return { status: 'done', suggestions: answer.suggestions }
}
