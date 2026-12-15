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

// --- Search: Open-Meteo geocoding --------------------------------------------------------------

const SEARCH_URL = 'https://geocoding-api.open-meteo.com/v1/search'
export const MAX_SUGGESTIONS = 5

export function buildSearchUrl(query: string): string {
  const url = new URL(SEARCH_URL)
  // searchParams.set encodes the user's text ("São Paulo", "a&b"): never concatenate it by hand
  url.searchParams.set('name', query)
  url.searchParams.set('count', String(MAX_SUGGESTIONS))
  url.searchParams.set('language', 'en')
  url.searchParams.set('format', 'json')
  return url.toString()
}

const nonEmpty = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/**
 * Adapter: geocoding JSON → Place[]. No match comes back with no `results` key at all, which is
 * [] here, not an error. Items without an id, coordinates or name are skipped instead of failing
 * the whole list.
 */
export function parsePlaces(json: unknown): Place[] {
  if (typeof json !== 'object' || json === null) return []
  const { results } = json as Record<string, unknown>
  if (!Array.isArray(results)) return []
  return results.flatMap((item: unknown): Place[] => {
    if (typeof item !== 'object' || item === null) return []
    const r = item as Record<string, unknown>
    if (!isNum(r.id) || !isNum(r.latitude) || !isNum(r.longitude) || !nonEmpty(r.name)) return []
    return [
      {
        id: r.id,
        name: r.name,
        country: nonEmpty(r.country) ? r.country : '',
        ...(nonEmpty(r.admin1) && { admin1: r.admin1 }),
        latitude: r.latitude,
        longitude: r.longitude,
      },
    ]
  })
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
