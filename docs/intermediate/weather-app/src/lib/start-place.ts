import { reverseGeocode } from './api'
import { BERLIN } from './geocoding'
import type { Place } from './types'

const WAIT_MS = 8000

/**
 * Asks the browser where the user is. getCurrentPosition's own `timeout` only starts after the user
 * answers the permission prompt, so an ignored prompt is covered by racing an 8 s timer.
 * Resolves to null when there is no answer, a denial or an error.
 */
function currentCoords(): Promise<GeolocationCoordinates | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), WAIT_MS)
    const done = (coords: GeolocationCoordinates | null) => {
      clearTimeout(timer)
      resolve(coords) // a promise settles once: a late answer after the timer is ignored
    }
    navigator.geolocation.getCurrentPosition(
      (position) => done(position.coords),
      () => done(null),
      { timeout: WAIT_MS, maximumAge: 600_000 },
    )
  })
}

/** The user's location named by reverse geocoding, or Berlin. */
export async function getStartPlace(signal?: AbortSignal): Promise<Place> {
  if (!('geolocation' in navigator)) return BERLIN
  const coords = await currentCoords()
  if (!coords) return BERLIN
  return reverseGeocode({ latitude: coords.latitude, longitude: coords.longitude }, fetch, signal)
}
