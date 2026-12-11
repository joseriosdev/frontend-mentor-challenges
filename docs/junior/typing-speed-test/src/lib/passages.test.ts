// Unit test for the runtime check of passages.json (lib/passages.ts).
import { describe, expect, it } from 'vitest'
import { parsePassages } from './passages'

describe('parsePassages', () => {
  it('accepts valid data and rejects a missing, empty or malformed difficulty', () => {
    const p = { id: 'a', text: 'Hello' }
    expect(parsePassages({ easy: [p], medium: [p], hard: [p] }).hard).toEqual([p])

    expect(() => parsePassages({ easy: [p], medium: [p] })).toThrow('"hard"')
    expect(() => parsePassages({ easy: [], medium: [p], hard: [p] })).toThrow('"easy"')
    expect(() => parsePassages({ easy: [p], medium: [{ id: 'b', txt: 'typo' }], hard: [p] })).toThrow('"medium"')
  })
})
