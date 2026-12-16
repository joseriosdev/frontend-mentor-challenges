import { describe, expect, test } from 'vitest';
import { filterCountries, parseRegion } from './filter';
import type { Country } from './types';

/** Minimal countries: only name and region matter to the filter. */
function country(name: string, region: string): Country {
  return {
    name,
    region,
    nativeName: name,
    subregion: '',
    population: 0,
    topLevelDomain: [],
    languages: [],
    alpha3Code: name.slice(0, 3).toUpperCase(),
    flags: { svg: '', png: '' },
  };
}

const fixture = [
  country('Belgium', 'Europe'),
  country('Belize', 'Americas'),
  country('Belarus', 'Europe'),
  country('Åland Islands', 'Europe'),
  country('Germany', 'Europe'),
];
const names = (list: Country[]) => list.map((c) => c.name);

describe('filterCountries', () => {
  // 2
  test('matches the name ignoring case, spaces and accents, keeping data order', () => {
    expect(names(filterCountries(fixture, { query: '  BEL ', region: null }))).toEqual(['Belgium', 'Belize', 'Belarus']);
    expect(names(filterCountries(fixture, { query: 'aland', region: null }))).toEqual(['Åland Islands']);
    expect(filterCountries(fixture, { query: '', region: null })).toHaveLength(5);
  });

  // 3
  test('combines the region with the query', () => {
    expect(names(filterCountries(fixture, { query: '', region: 'Europe' }))).toEqual([
      'Belgium',
      'Belarus',
      'Åland Islands',
      'Germany',
    ]);
    expect(names(filterCountries(fixture, { query: 'bel', region: 'Europe' }))).toEqual(['Belgium', 'Belarus']);
    expect(filterCountries(fixture, { query: 'bel', region: 'Asia' })).toEqual([]);
  });
});

describe('parseRegion', () => {
  // 4
  test('accepts the five slugs case-insensitively, anything else means all regions', () => {
    expect(parseRegion('europe')).toBe('Europe');
    expect(parseRegion('AMERICAS')).toBe('Americas');
    expect(parseRegion('america')).toBeNull(); // the label, not the slug
    expect(parseRegion(null)).toBeNull();
    expect(parseRegion('polar')).toBeNull();
  });
});
