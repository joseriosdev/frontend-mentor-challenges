import { indexByCode } from './detail';
import type { CountriesData, Country } from './types';

/** One promise for the whole session: the loader re-runs on every search param change, the request doesn't. */
let cache: Promise<CountriesData> | null = null;

/**
 * Fetches ./data.json (relative to the page, so it works under any sub-path) once.
 * A failed request is forgotten, so "Try again" really fetches again.
 */
export function loadCountries(): Promise<CountriesData> {
  cache ??= fetch('./data.json')
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((raw: unknown) => {
      if (!Array.isArray(raw)) throw new Error('Unexpected data shape');
      const list = raw as Country[];
      return { list, byCode: indexByCode(list) };
    })
    .catch((err: unknown) => {
      cache = null;
      throw err;
    });
  return cache;
}
