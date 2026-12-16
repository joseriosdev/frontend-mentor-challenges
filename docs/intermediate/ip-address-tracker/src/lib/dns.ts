// Google DNS-over-HTTPS (JSON API): turns a domain into an IPv4 address, because ipwho.is only takes IPs.
import type { DnsResponse } from './types'

const DNS_BASE = 'https://dns.google/resolve'
const NOERROR = 0
const A_RECORD = 1 // CNAME records are type 5

export function buildDnsUrl(domain: string): string {
  const url = new URL(DNS_BASE)
  url.searchParams.set('name', domain)
  url.searchParams.set('type', 'A')
  return url.href
}

export function isDnsResponse(value: unknown): value is DnsResponse {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return typeof v.Status === 'number' && (v.Answer === undefined || Array.isArray(v.Answer))
}

/** First A record of the answer, skipping CNAME hops; null for NXDOMAIN (Status 3) or no A record. */
export function pickIpFromDns(res: DnsResponse): string | null {
  if (res.Status !== NOERROR) return null
  return res.Answer?.find((record) => record.type === A_RECORD)?.data ?? null
}
