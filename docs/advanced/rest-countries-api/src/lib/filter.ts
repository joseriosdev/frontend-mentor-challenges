import type { Country, Region } from './types';

/** Filter options in display order. `slug` is the ?region= value, `label` the text from the design. */
export const REGIONS: readonly { value: Region; slug: string; label: string }[] = [
  { value: 'Africa', slug: 'africa', label: 'Africa' },
  { value: 'Americas', slug: 'americas', label: 'America' },
  { value: 'Asia', slug: 'asia', label: 'Asia' },
  { value: 'Europe', slug: 'europe', label: 'Europe' },
  { value: 'Oceania', slug: 'oceania', label: 'Oceania' },
];

/** Lowercase, trimmed and without accents, so "  Åland " and "aland" compare equal. */
export function normalizeText(s: string): string {
  // NFD splits "Å" into "A" + a combining ring, then the \p{Diacritic} class removes the ring.
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

/**
 * Turns the untrusted ?region= value into a Region, or null for "all regions".
 * Anything unknown ("polar", "america", "") is treated as no filter rather than an error.
 */
export function parseRegion(param: string | null): Region | null {
  if (param === null) return null;
  const slug = param.toLowerCase();
  return REGIONS.find((r) => r.slug === slug)?.value ?? null;
}

/** Countries whose name contains the query (accent and case insensitive) and in the region; data order is kept. */
export function filterCountries(
  list: readonly Country[],
  { query, region }: { query: string; region: Region | null },
): Country[] {
  const needle = normalizeText(query);
  return list.filter(
    (c) => (region === null || c.region === region) && (needle === '' || normalizeText(c.name).includes(needle)),
  );
}
