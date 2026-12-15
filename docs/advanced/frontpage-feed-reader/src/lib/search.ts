// Text search over items the library already holds in memory: no index, no
// server. A few thousand short records (title + excerpt) scan in milliseconds,
// so a plain filter is the simplest thing that is fast enough. Pure.

/**
 * Lowercase with accents stripped ("Café" → "cafe"), so "cafe" finds "Café"
 * and the other way round. NFD splits "é" into "e" + a combining accent,
 * which the regex then drops.
 */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/** The query's words, folded: "  Container   Queries " → ["container", "queries"]. */
export function searchTerms(query: string): string[] {
  return foldText(query).split(/\s+/).filter(Boolean);
}

/**
 * Every term appears somewhere in the text. Substrings count ("contain" finds
 * "container"), and `includes` takes the term literally: "c++" or ".net" are
 * just characters here, never a pattern that could throw.
 */
export function matchesAll(text: string, terms: string[]): boolean {
  const folded = foldText(text);
  return terms.every((term) => folded.includes(term));
}
