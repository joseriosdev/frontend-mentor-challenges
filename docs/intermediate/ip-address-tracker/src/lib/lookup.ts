// The only module that does I/O. Everything it calls is pure and unit-tested.
import { buildDnsUrl, isDnsResponse, pickIpFromDns } from './dns'
import { buildIpwhoUrl, ipwhoErrorKind, isIpwhoResponse, toLocationInfo } from './ipwho'
import type { LookupErrorKind, LookupQuery, LookupResult } from './types'

export function errorMessage(kind: LookupErrorKind): string {
  switch (kind) {
    case 'invalid':
      return "We couldn't find that address. Check it and try again."
    case 'reserved':
      return 'That is a private or reserved IP address, so it has no public location.'
    case 'no-address':
      return "We couldn't find an IPv4 address for that domain."
    case 'rate-limit':
      return 'Too many lookups right now. Please wait a minute and try again.'
    case 'network':
      return 'Something went wrong. Please try again in a moment.'
    default: {
      const unhandled: never = kind // a new kind without a message is a type error
      return unhandled
    }
  }
}

type Step<T> = { ok: true; value: T } | { ok: false; kind: LookupErrorKind }

const fail = (kind: LookupErrorKind): LookupResult => ({ ok: false, message: errorMessage(kind) })

async function getJson(url: string, fetchFn: typeof fetch): Promise<Step<unknown>> {
  const response = await fetchFn(url)
  if (response.status === 429) return { ok: false, kind: 'rate-limit' }
  if (!response.ok) return { ok: false, kind: 'network' }
  return { ok: true, value: await response.json() }
}

/** The IP to ask ipwho.is about: none (own IP), the typed one, or the domain's A record. */
async function resolveIp(query: LookupQuery, fetchFn: typeof fetch): Promise<Step<string | undefined>> {
  switch (query.kind) {
    case 'self':
      return { ok: true, value: undefined }
    case 'ip':
      return { ok: true, value: query.value }
    case 'domain': {
      const dns = await getJson(buildDnsUrl(query.value), fetchFn)
      if (!dns.ok) return dns
      if (!isDnsResponse(dns.value)) return { ok: false, kind: 'network' }
      const ip = pickIpFromDns(dns.value)
      return ip ? { ok: true, value: ip } : { ok: false, kind: 'no-address' }
    }
  }
}

/** Never rejects: every failure (HTTP, an error inside a 200, offline, bad JSON) becomes { ok: false }. */
export async function fetchLocation(query: LookupQuery, fetchFn: typeof fetch = fetch): Promise<LookupResult> {
  try {
    const ip = await resolveIp(query, fetchFn)
    if (!ip.ok) return fail(ip.kind) // the second request never runs

    const geo = await getJson(buildIpwhoUrl(ip.value), fetchFn)
    if (!geo.ok) return fail(geo.kind)
    if (!isIpwhoResponse(geo.value)) return fail('network')
    if (!geo.value.success) return fail(ipwhoErrorKind(geo.value.message ?? ''))
    return { ok: true, data: toLocationInfo(geo.value) }
  } catch {
    return fail('network')
  }
}
