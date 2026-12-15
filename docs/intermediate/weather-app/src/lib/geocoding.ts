import type { Place } from './types'

/** The design's city, and the fallback when the user doesn't share a location. */
export const BERLIN: Place = {
  id: 2950159,
  name: 'Berlin',
  country: 'Germany',
  admin1: 'State of Berlin',
  latitude: 52.52437,
  longitude: 13.41053,
}

/** "Berlin, Germany", or just "Berlin" when the country is unknown. */
export function placeLabel(place: Place): string {
  return place.country ? `${place.name}, ${place.country}` : place.name
}

// --- Reverse geocoding (first load only): Open-Meteo has none, BigDataCloud's client endpoint needs no key ---

const REVERSE_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client'

type Coords = { latitude: number; longitude: number }

export function buildReverseUrl({ latitude, longitude }: Coords): string {
  const url = new URL(REVERSE_URL)
  url.searchParams.set('latitude', String(latitude))
  url.searchParams.set('longitude', String(longitude))
  url.searchParams.set('localityLanguage', 'en')
  return url.toString()
}

const nonEmpty = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''

/**
 * Adapter: BigDataCloud JSON → Place. id -1: not a geocoding id, only used as a React key.
 * Anything unusable still gives a place with the coordinates, so the weather loads anyway.
 */
export function parseReverseGeocode(json: unknown, { latitude, longitude }: Coords): Place {
  const data = typeof json === 'object' && json !== null ? (json as Record<string, unknown>) : {}
  const name = nonEmpty(data.city) ? data.city : nonEmpty(data.locality) ? data.locality : 'Your location'
  const country = nonEmpty(data.countryName) ? data.countryName : ''
  return { id: -1, name, country, latitude, longitude }
}
