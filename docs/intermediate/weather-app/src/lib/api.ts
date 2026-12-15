// The effectful edge: every network call lives here. The URL builders and parsers are pure (forecast.ts,
// geocoding.ts); these functions only glue them to fetch.
// - fetchFn is injected (defaults to the real fetch), so tests can pass a fake.
// - They never throw for network, HTTP or JSON problems: they return null / a fallback.
// - The one exception: when the *caller* aborts, the error is rethrown, so a cancelled request is
//   ignored instead of being shown as an API error.

import { buildForecastUrl, parseForecast } from './forecast'
import { buildReverseUrl, parseReverseGeocode } from './geocoding'
import type { Forecast, Place } from './types'

type FetchFn = typeof fetch

const TIMEOUT_MS = 10_000

/** The caller's signal plus a timeout. A timeout aborts with a TimeoutError, which counts as a failure. */
function withTimeout(signal?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

async function getJson(url: string, fetchFn: FetchFn, signal?: AbortSignal): Promise<unknown> {
  try {
    const res = await fetchFn(url, { signal: withTimeout(signal) })
    if (!res.ok) return null
    return await res.json()
  } catch (error) {
    if (signal?.aborted) throw error // cancelled by the caller: let it bubble up
    return null // network down, timeout, bad JSON
  }
}

export async function fetchForecast(place: Place, fetchFn: FetchFn = fetch, signal?: AbortSignal): Promise<Forecast | null> {
  return parseForecast(await getJson(buildForecastUrl(place), fetchFn, signal))
}

export async function reverseGeocode(
  coords: { latitude: number; longitude: number },
  fetchFn: FetchFn = fetch,
  signal?: AbortSignal,
): Promise<Place> {
  return parseReverseGeocode(await getJson(buildReverseUrl(coords), fetchFn, signal), coords)
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}
