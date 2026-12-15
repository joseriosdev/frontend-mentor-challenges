import { describe, expect, it } from 'vitest';
import { applyFetchSuccess, classifyFetchError, feedHealth, retryDelay } from './fetch-status.ts';
import type { Feed, ParsedFeed } from './types.ts';

const NOW = Date.parse('2026-03-10T12:00:00Z');
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000).toISOString();

const feed = (changes: Partial<Feed> = {}): Feed => ({
  id: 'f1',
  url: 'https://example.com/feed',
  title: 'Example',
  categoryId: null,
  addedAt: daysAgo(100),
  errorCount: 0,
  ...changes,
});

describe('fetch status rules (unit test 6)', () => {
  it('classifies errors, backs off exponentially, computes feed health and applies a success', () => {
    // Permanent vs temporary, with plain-language messages
    expect(classifyFetchError('http', 404)).toEqual({
      temporary: false,
      message: 'Feed not found (404). It may have moved.',
    });
    expect(classifyFetchError('http', 503).temporary).toBe(true);
    expect(classifyFetchError('timeout')).toEqual({ temporary: true, message: 'The site took too long to answer.' });

    // 30 s, 1 min, 2 min… capped at 30 min (random 0.5 = no jitter)
    const delays = [0, 1, 2, 3, 4, 5, 6, 7].map((attempt) => retryDelay(attempt, () => 0.5) / 1000);
    expect(delays).toEqual([30, 60, 120, 240, 480, 960, 1800, 1800]);

    // Health: failing > stale (newest item > 30 days) > active
    const failing = feed({
      lastSuccessAt: daysAgo(2),
      lastError: { kind: 'http', status: 404, temporary: false, message: '', at: daysAgo(1) },
    });
    expect(feedHealth(failing, daysAgo(3), NOW)).toBe('error');
    expect(feedHealth(feed({ lastSuccessAt: daysAgo(0) }), daysAgo(45), NOW)).toBe('stale');
    expect(feedHealth(feed({ lastSuccessAt: daysAgo(0) }), daysAgo(1), NOW)).toBe('active');

    // A success: our name wins over the feed's own title (which only fills an
    // empty one), the URL changes only when the feed moved permanently
    const parsed: ParsedFeed = { format: 'rss2', title: 'Example Blog: News, Tips & More', items: [] };
    const fetchedAt = daysAgo(0);
    const moved = applyFetchSuccess(feed({ errorCount: 2 }), parsed, { movedTo: 'https://example.com/rss', fetchedAt });
    expect(moved).toMatchObject({ title: 'Example', url: 'https://example.com/rss', errorCount: 0, lastSuccessAt: fetchedAt });
    const added = applyFetchSuccess(feed({ title: '' }), parsed, { movedTo: null, fetchedAt });
    expect(added).toMatchObject({ title: 'Example Blog: News, Tips & More', url: 'https://example.com/feed' });
  });
});
