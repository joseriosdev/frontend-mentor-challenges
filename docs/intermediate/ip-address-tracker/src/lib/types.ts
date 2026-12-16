/** What the search box can contain once parsed. */
export type ParsedQuery =
  | { kind: 'self' }
  | { kind: 'ip'; value: string }
  | { kind: 'domain'; value: string }
  | { kind: 'empty' }
  | { kind: 'invalid' }

/** The queries that can be looked up: the type system keeps `empty` and `invalid` away from the API. */
export type LookupQuery = Extract<ParsedQuery, { kind: 'self' | 'ip' | 'domain' }>

/** The app's own shape for one result (what the card and the map show). */
export type LocationInfo = {
  ip: string
  location: string
  timezone: string
  isp: string
  lat: number
  lng: number
}

/** ipwho.is response, limited to the `fields` the app asks for. */
export type IpwhoSuccess = {
  success: true
  ip: string
  city?: string
  region?: string
  postal?: string
  latitude: number
  longitude: number
  timezone?: { utc?: string }
  connection?: { isp?: string }
}
export type IpwhoFailure = { success: false; message?: string }
export type IpwhoResponse = IpwhoSuccess | IpwhoFailure

/** Google DNS-over-HTTPS JSON answer (only the parts used). */
export type DnsRecord = { name: string; type: number; data: string }
export type DnsResponse = { Status: number; Answer?: DnsRecord[] }

export type LookupErrorKind = 'invalid' | 'reserved' | 'no-address' | 'rate-limit' | 'network'

/** Result type: errors are data, fetchLocation never rejects. */
export type LookupResult = { ok: true; data: LocationInfo } | { ok: false; message: string }

/** What the UI renders: the latest result, the last good location for the map, and the query behind the result. */
export type TrackerState = { result: LookupResult; lastGood: LocationInfo | null; query: LookupQuery | null }
