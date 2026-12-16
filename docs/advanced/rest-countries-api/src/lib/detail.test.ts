import { describe, expect, test } from 'vitest';
import { indexByCode, toCountryDetail } from './detail';
import type { Country } from './types';

function country(overrides: Partial<Country> & Pick<Country, 'name' | 'alpha3Code'>): Country {
  return {
    nativeName: overrides.name,
    capital: 'Capital',
    region: 'Europe',
    subregion: 'Western Europe',
    population: 1,
    topLevelDomain: ['.xx'],
    currencies: [{ code: 'EUR', name: 'Euro', symbol: '€' }],
    languages: [{ name: 'English' }],
    flags: { svg: `${overrides.alpha3Code}.svg`, png: `${overrides.alpha3Code}.png` },
    ...overrides,
  };
}

const neighbours = indexByCode([
  country({ name: 'France', alpha3Code: 'FRA' }),
  country({ name: 'Germany', alpha3Code: 'DEU' }),
  country({ name: 'Luxembourg', alpha3Code: 'LUX' }),
  country({ name: 'Netherlands', alpha3Code: 'NLD' }),
]);

describe('toCountryDetail', () => {
  // 6
  test('formats the facts and resolves borders to names in data order', () => {
    const belgium = country({
      name: 'Belgium',
      alpha3Code: 'BEL',
      nativeName: 'België',
      population: 11319511,
      topLevelDomain: ['.be'],
      languages: [{ name: 'Dutch' }, { name: 'French' }, { name: 'German' }],
      borders: ['FRA', 'DEU', 'LUX', 'NLD'],
    });
    const detail = toCountryDetail(belgium, neighbours);
    expect(detail.population).toBe('11,319,511');
    expect(detail.languages).toBe('Dutch, French, German');
    expect(detail.currencies).toBe('Euro');
    expect(detail.nativeName).toBe('België');
    expect(detail.borders).toEqual([
      { code: 'FRA', name: 'France' },
      { code: 'DEU', name: 'Germany' },
      { code: 'LUX', name: 'Luxembourg' },
      { code: 'NLD', name: 'Netherlands' },
    ]);
  });

  // 7
  test('falls back for missing data and skips unknown border codes', () => {
    const antarctica = country({
      name: 'Antarctica',
      alpha3Code: 'ATA',
      capital: undefined,
      currencies: undefined,
      borders: undefined,
      population: 0,
    });
    const detail = toCountryDetail(antarctica, neighbours);
    expect(detail.capital).toBe('N/A');
    expect(detail.currencies).toBe('N/A');
    expect(detail.borders).toEqual([]);
    expect(detail.population).toBe('0');

    const withUnknown = country({ name: 'Somewhere', alpha3Code: 'SMW', borders: ['FRA', 'XXX'] });
    expect(() => toCountryDetail(withUnknown, neighbours)).not.toThrow();
    expect(toCountryDetail(withUnknown, neighbours).borders).toEqual([{ code: 'FRA', name: 'France' }]);
  });
});
