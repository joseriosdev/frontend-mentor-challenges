import { describe, expect, it } from 'vitest'
import { parseQuery } from './query'

describe('parseQuery', () => {
  it('accepts IPv4, IPv6 and a pasted URL as a lowercased domain', () => {
    expect(parseQuery('  192.212.174.101 ')).toEqual({ kind: 'ip', value: '192.212.174.101' })
    expect(parseQuery('2001:4860:4860::8888')).toEqual({ kind: 'ip', value: '2001:4860:4860::8888' })
    expect(parseQuery('https://Example.com/path?x=1')).toEqual({ kind: 'domain', value: 'example.com' })
  })

  it('rejects empty input, out-of-range octets and text with spaces', () => {
    expect(parseQuery('')).toEqual({ kind: 'empty' })
    expect(parseQuery('999.1.1.1')).toEqual({ kind: 'invalid' }) // all-numeric labels: not a domain either
    expect(parseQuery('not a domain')).toEqual({ kind: 'invalid' })
  })
})
