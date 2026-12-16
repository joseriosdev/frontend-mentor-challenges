import { formatList, formatPopulation } from './format';
import type { Country, CountryDetail } from './types';

/** alpha3Code → country, built once: finds the country for /country/:code and names its borders in O(1). */
export function indexByCode(list: readonly Country[]): Map<string, Country> {
  return new Map(list.map((c) => [c.alpha3Code, c]));
}

/**
 * View model of the detail page: turns the raw country into display strings, with every
 * fallback ("N/A", "0") in this one tested place, so the JSX has no data logic.
 */
export function toCountryDetail(country: Country, byCode: ReadonlyMap<string, Country>): CountryDetail {
  return {
    name: country.name,
    nativeName: country.nativeName,
    population: formatPopulation(country.population),
    region: country.region,
    subregion: country.subregion,
    capital: country.capital ?? 'N/A',
    topLevelDomain: formatList(country.topLevelDomain),
    currencies: formatList(country.currencies?.map((c) => c.name) ?? []),
    languages: formatList(country.languages.map((l) => l.name)),
    // Data order; a code with no country is skipped rather than shown as a broken link.
    borders: (country.borders ?? []).flatMap((code) => {
      const neighbour = byCode.get(code);
      return neighbour ? [{ code, name: neighbour.name }] : [];
    }),
    flag: { src: country.flags.svg, alt: `Flag of ${country.name}` },
  };
}
