import { describe, expect, it } from 'vitest';
import { parseFeedDate } from './dates.ts';

describe('parseFeedDate (unit test 4)', () => {
  it('turns RFC 822, ISO 8601 and common non-standard dates into UTC ISO strings', () => {
    expect(parseFeedDate('Mon, 15 Jan 2024 10:30:00 GMT')).toBe('2024-01-15T10:30:00.000Z');
    expect(parseFeedDate('Mon, 15 Jan 2024 10:30:00 PST')).toBe('2024-01-15T18:30:00.000Z');
    expect(parseFeedDate('2024-01-15T10:30:00+01:00')).toBe('2024-01-15T09:30:00.000Z');
    expect(parseFeedDate('2024-01-15 10:30:00')).toBe('2024-01-15T10:30:00.000Z'); // no zone = UTC
    expect(parseFeedDate('15 Jan 24 10:30 +0000')).toBe('2024-01-15T10:30:00.000Z'); // no weekday, 2-digit year
    expect(parseFeedDate('Sun,  15  Jan 2024 10:30:00 GMT')).toBe('2024-01-15T10:30:00.000Z'); // wrong weekday, extra spaces
    expect(parseFeedDate('garbage')).toBeNull();
    expect(parseFeedDate('')).toBeNull();
    expect(parseFeedDate(undefined)).toBeNull();
  });
});
