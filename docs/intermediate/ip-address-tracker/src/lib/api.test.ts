import { describe, expect, it } from 'vitest'
import { buildDnsUrl, pickIpFromDns } from './dns'
import { formatLocation } from './format'
import { IPWHO_FIELDS, buildIpwhoUrl, ipwhoErrorKind, toLocationInfo } from './ipwho'
import { errorMessage } from './lookup'
import { INITIAL_STATE, nextState } from './state'
import type { IpwhoSuccess, LocationInfo } from './types'

const brooklyn: IpwhoSuccess = {
  success: true,
  ip: '192.212.174.101',
  city: 'Brooklyn',
  region: 'New York',
  postal: '10001',
  latitude: 40.6501,
  longitude: -73.9496,
  timezone: { utc: '-05:00' },
  connection: { isp: 'SpaceX Starlink' },
}

describe('API URLs', () => {
  it('builds the ipwho.is URL (own IP or a given one) and the DNS-over-HTTPS URL', () => {
    const own = new URL(buildIpwhoUrl())
    const given = new URL(buildIpwhoUrl('8.8.8.8'))
    expect(own.origin).toBe('https://ipwho.is')
    expect(own.pathname).toBe('/')
    expect(given.pathname).toBe('/8.8.8.8')
    expect(own.searchParams.get('fields')).toBe(IPWHO_FIELDS)
    expect(given.searchParams.get('fields')).toBe(IPWHO_FIELDS)

    const dns = new URL(buildDnsUrl('example.com'))
    expect(dns.origin + dns.pathname).toBe('https://dns.google/resolve')
    expect(dns.searchParams.get('name')).toBe('example.com')
    expect(dns.searchParams.get('type')).toBe('A')
  })
})

describe('toLocationInfo and formatLocation', () => {
  it('maps an ipwho.is response to the card facts, dropping empty location parts', () => {
    expect(toLocationInfo(brooklyn)).toEqual({
      ip: '192.212.174.101',
      location: 'Brooklyn, New York 10001',
      timezone: 'UTC -05:00',
      isp: 'SpaceX Starlink',
      lat: 40.6501,
      lng: -73.9496,
    })
    expect(formatLocation({ city: '', region: 'Texas', postalCode: '' })).toBe('Texas')
    expect(formatLocation({ city: '', region: '', postalCode: '' })).toBe('—')
  })
})

describe('pickIpFromDns', () => {
  it('follows a CNAME chain to the first A record, and returns null when there is none', () => {
    const cnameChain = {
      Status: 0,
      Answer: [
        { name: 'www.github.com.', type: 5, data: 'github.com.' },
        { name: 'github.com.', type: 1, data: '140.82.113.3' },
      ],
    }
    expect(pickIpFromDns(cnameChain)).toBe('140.82.113.3')
    expect(pickIpFromDns({ Status: 3 })).toBeNull() // NXDOMAIN: no such domain
    expect(
      pickIpFromDns({ Status: 0, Answer: [{ name: 'ipv6.google.com.', type: 5, data: 'ipv6.l.google.com.' }] }),
    ).toBeNull() // CNAME only, no IPv4
  })
})

describe('nextState', () => {
  it('keeps the last good location when a lookup fails', () => {
    const mountainView: LocationInfo = { ...toLocationInfo(brooklyn), ip: '142.250.185.78', location: 'Mountain View, California 94043' }
    const start = nextState(INITIAL_STATE, { ok: true, data: toLocationInfo(brooklyn) }, { kind: 'self' })

    const afterOk = nextState(start, { ok: true, data: mountainView }, { kind: 'domain', value: 'google.com' })
    expect(afterOk.lastGood).toEqual(mountainView)

    const error = { ok: false as const, message: errorMessage('invalid') }
    const afterError = nextState(afterOk, error, { kind: 'ip', value: '1.2.3.4' })
    expect(afterError.result).toEqual(error)
    expect(afterError.lastGood).toEqual(mountainView)
  })
})

describe('errors', () => {
  it('classifies ipwho.is error messages and turns every kind into user text', () => {
    expect(ipwhoErrorKind('Reserved range')).toBe('reserved')
    expect(ipwhoErrorKind('Invalid IP address')).toBe('invalid')
    expect(errorMessage('reserved')).toBe('That is a private or reserved IP address, so it has no public location.')
    expect(errorMessage('no-address')).toBe("We couldn't find an IPv4 address for that domain.")
    expect(errorMessage('network')).toBe('Something went wrong. Please try again in a moment.')
  })
})
