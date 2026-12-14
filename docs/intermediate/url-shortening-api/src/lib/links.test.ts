import { describe, expect, it } from 'vitest';
import { addLink, MAX_LINKS, parseStoredLinks } from './links';
import type { ShortLink } from './types';

function makeLink(n: number): ShortLink {
  return { id: `id-${n}`, original: `https://example.com/${n}`, short: `https://is.gd/${n}`, createdAt: n };
}

describe('parseStoredLinks', () => {
  it('returns an empty list for missing or broken data and keeps only valid items', () => {
    expect(parseStoredLinks(null)).toEqual([]);
    expect(parseStoredLinks('{not json')).toEqual([]);
    expect(parseStoredLinks('{"a":1}')).toEqual([]);

    const valid = makeLink(1);
    const raw = JSON.stringify([valid, { id: 'broken', original: 42 }]);
    expect(parseStoredLinks(raw)).toEqual([valid]);
  });
});

describe('addLink', () => {
  it('puts the new link first, drops the older duplicate and keeps the cap', () => {
    const list = Array.from({ length: MAX_LINKS }, (_, i) => makeLink(i));
    const copy = structuredClone(list);
    const again = { ...makeLink(5), id: 'new', createdAt: 99 };

    const result = addLink(list, again);
    expect(result[0]).toBe(again);
    expect(result.filter((item) => item.original === again.original)).toHaveLength(1);
    expect(result).toHaveLength(MAX_LINKS);

    // A brand-new link on a full list pushes the oldest one out
    const fresh = makeLink(100);
    const capped = addLink(list, fresh);
    expect(capped).toHaveLength(MAX_LINKS);
    expect(capped.at(-1)).toEqual(makeLink(MAX_LINKS - 2));

    expect(list).toEqual(copy); // the input was not mutated
  });
});
