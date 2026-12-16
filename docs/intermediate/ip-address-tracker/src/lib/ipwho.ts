// Adapter for ipwho.is: the only file that knows its URL, its response shape and its error texts.
import { formatLocation, formatTimezone } from './format'
import type { IpwhoResponse, IpwhoSuccess, LocationInfo, LookupErrorKind } from './types'

const IPWHO_BASE = 'https://ipwho.is/'
/** Ask only for what the card and the map use. */
export const IPWHO_FIELDS =
  'success,message,ip,city,region,postal,latitude,longitude,timezone.utc,connection.isp'

/** No ip → ipwho.is answers for the caller's own IP. */
export function buildIpwhoUrl(ip?: string): string {
  const url = new URL(ip ? encodeURIComponent(ip) : '', IPWHO_BASE)
  url.searchParams.set('fields', IPWHO_FIELDS)
  return url.href
}

/** Narrows the parsed JSON (unknown) before anything reads it. */
export function isIpwhoResponse(value: unknown): value is IpwhoResponse {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  if (v.success === false) return true
  return (
    v.success === true &&
    typeof v.ip === 'string' &&
    typeof v.latitude === 'number' &&
    typeof v.longitude === 'number'
  )
}

export function toLocationInfo(res: IpwhoSuccess): LocationInfo {
  return {
    ip: res.ip,
    location: formatLocation({ city: res.city, region: res.region, postalCode: res.postal }),
    timezone: formatTimezone(res.timezone?.utc ?? ''),
    isp: res.connection?.isp?.trim() || '—',
    lat: res.latitude,
    lng: res.longitude,
  }
}

/** ipwho.is reports bad input inside an HTTP 200: { success: false, message }. */
export function ipwhoErrorKind(message: string): LookupErrorKind {
  return message === 'Reserved range' ? 'reserved' : 'invalid'
}
