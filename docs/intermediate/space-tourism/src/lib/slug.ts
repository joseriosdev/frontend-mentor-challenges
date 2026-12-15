/** 'Launch vehicle' → 'launch-vehicle'. Used for the tab part of the URL. */
export function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * The item with this slug, or the first item when there is none.
 * parseRoute already guarantees valid slugs; the fallback makes that contract
 * explicit here, so a page can never crash on an unknown slug (no `!` needed).
 */
export function findBySlug<T extends { slug: string }>(items: readonly T[], slug: string): T {
  return items.find((item) => item.slug === slug) ?? items[0];
}
