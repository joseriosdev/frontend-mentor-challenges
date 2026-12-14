import type { ShortLink } from './types';

export const STORAGE_KEY = 'shortly:links';
export const MAX_LINKS = 10;

export function isShortLink(value: unknown): value is ShortLink {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.original === 'string' &&
    typeof item.short === 'string' &&
    typeof item.createdAt === 'number'
  );
}

/**
 * Reads the saved list. Storage is outside our control (old versions, manual edits),
 * so anything unexpected becomes an empty list or is dropped, never an exception.
 */
export function parseStoredLinks(raw: string | null): ShortLink[] {
  if (raw === null) return [];

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!Array.isArray(data)) return [];
  return data.filter(isShortLink).slice(0, MAX_LINKS);
}

/**
 * Returns a new list with `link` first. An older entry for the same original URL is
 * removed (it moves to the top instead of repeating), and the list is capped at `max`.
 */
export function addLink(list: readonly ShortLink[], link: ShortLink, max = MAX_LINKS): ShortLink[] {
  return [link, ...list.filter((item) => item.original !== link.original)].slice(0, max);
}
