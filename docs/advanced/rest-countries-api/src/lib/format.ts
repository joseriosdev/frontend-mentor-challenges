const numberFormat = new Intl.NumberFormat('en-US');

/** 11319511 → "11,319,511". The locale is fixed so the output matches the design everywhere. */
export function formatPopulation(n: number): string {
  return numberFormat.format(n);
}

/** ["Dutch", "French"] → "Dutch, French"; an empty list → the fallback. */
export function formatList(items: string[], fallback = 'N/A'): string {
  return items.length > 0 ? items.join(', ') : fallback;
}
