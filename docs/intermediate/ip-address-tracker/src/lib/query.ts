import type { ParsedQuery } from './types'

const OCTET = '(25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)'
const IPV4 = new RegExp(`^${OCTET}(\\.${OCTET}){3}$`)
const HEX_GROUP = /^[0-9a-f]{1,4}$/i
const LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i
const TLD = /^[a-z]{2,63}$/i

export function isIPv4(text: string): boolean {
  return IPV4.test(text)
}

/** Pragmatic IPv6 check: hex groups, at most one "::", optional IPv4 tail. Not a full RFC parser. */
export function isIPv6(text: string): boolean {
  if (!text.includes(':') || !/^[0-9a-f:.]+$/i.test(text)) return false
  const halves = text.split('::')
  if (halves.length > 2) return false

  const groups = halves.flatMap((half) => (half === '' ? [] : half.split(':')))
  const last = groups.at(-1) ?? ''
  const hasV4Tail = last.includes('.')
  if (hasV4Tail && !isIPv4(last)) return false

  const hexGroups = hasV4Tail ? groups.slice(0, -1) : groups
  if (!hexGroups.every((g) => HEX_GROUP.test(g))) return false

  const size = hexGroups.length + (hasV4Tail ? 2 : 0) // an IPv4 tail fills two groups
  return halves.length === 2 ? size < 8 : size === 8
}

function isDomain(host: string): boolean {
  if (host.length > 253) return false
  const labels = host.split('.')
  if (labels.length < 2 || !labels.every((l) => LABEL.test(l))) return false
  return TLD.test(labels.at(-1)!) // all-numeric "domains" such as 999.1.1.1 fail here
}

/** Pulls the host out of whatever was pasted: "https://Example.com:8080/path?x" → "Example.com". */
function toHost(input: string): string {
  let host = input.replace(/^https?:\/\//i, '')
  if (host.startsWith('[')) {
    // Bracketed IPv6, as in URLs: [2001:db8::1]:443
    const end = host.indexOf(']')
    return end === -1 ? host : host.slice(1, end)
  }
  host = host.split(/[/?#]/)[0]
  if (host.split(':').length === 2) host = host.replace(/:\d*$/, '') // one colon = a port, not IPv6
  return host.replace(/\.$/, '') // trailing dot of a fully qualified name
}

export function parseQuery(input: string): ParsedQuery {
  const trimmed = input.trim()
  if (trimmed === '') return { kind: 'empty' }
  if (/\s/.test(trimmed)) return { kind: 'invalid' }

  const host = toHost(trimmed)
  if (isIPv4(host) || isIPv6(host)) return { kind: 'ip', value: host }
  if (isDomain(host)) return { kind: 'domain', value: host.toLowerCase() }
  return { kind: 'invalid' }
}

/** Same lookup twice? Used to skip a repeated search (fair use of the free API). */
export function sameQuery(a: ParsedQuery, b: ParsedQuery): boolean {
  if (a.kind !== b.kind) return false
  return !('value' in a) || a.value === (b as typeof a).value
}
