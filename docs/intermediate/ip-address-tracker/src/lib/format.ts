const MISSING = '—'

type Place = { city?: string; region?: string; postalCode?: string }

/** "Brooklyn, New York 10001", dropping empty parts and their separators; nothing at all → "—". */
export function formatLocation({ city, region, postalCode }: Place): string {
  const place = [city, region]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(', ')
  const text = [place, postalCode?.trim()].filter(Boolean).join(' ')
  return text || MISSING
}

/** "-05:00" → "UTC -05:00"; "" → "—". */
export function formatTimezone(offset: string): string {
  const trimmed = offset.trim()
  return trimmed ? `UTC ${trimmed}` : MISSING
}
