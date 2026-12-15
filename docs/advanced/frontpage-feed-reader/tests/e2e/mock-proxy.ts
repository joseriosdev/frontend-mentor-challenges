// Browser tests never touch the real web. This replaces the feed proxy inside
// the browser (page.route), answering by the `url` parameter like the real
// /api/frontpage/feed does, and blocks every other external request (feed
// icons, article images), so the tests are fast, offline and deterministic.

import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

const fixture = (name: string) => readFileSync(new URL(`../../src/test/fixtures/${name}`, import.meta.url), 'utf8');

/** The fixed "now" of every test: items dated relative to it land in Today/Yesterday. */
export const NOW = '2026-03-10T12:00:00Z';

export const DEAD_URL = 'https://example.com/this-feed-does-not-exist.xml';

/** Not in the seed: browser test 2 adds it by URL */
export const NEW_FEED_URL = 'https://example.org/feed.xml';

const FIXTURES: Record<string, string> = {
  'https://css-tricks.com/feed/': fixture('rss2.xml'),
  'https://web.dev/feed.xml': fixture('atom.xml'),
  'https://blog.cloudflare.com/rss/': fixture('cloudflare.xml'),
  [NEW_FEED_URL]: fixture('example-org.xml'),
  // Browser test 3 searches "container": a title match to mark
  'https://www.smashingmagazine.com/feed/': fixture('smashing.xml'),
};

/** A one-item RSS feed for every other seeded URL, dated this morning. */
function tinyFeed(url: string): string {
  const host = new URL(url).hostname.replace(/^www\./, '');
  return `<?xml version="1.0"?>
<rss version="2.0"><channel>
  <title>${host}</title><link>https://${host}/</link>
  <item>
    <title>Latest from ${host}</title>
    <link>https://${host}/latest</link>
    <guid>${url}#latest</guid>
    <pubDate>Tue, 10 Mar 2026 09:00:00 GMT</pubDate>
    <description>A short summary from ${host}.</description>
  </item>
</channel></rss>`;
}

export async function mockFeedProxy(page: Page): Promise<void> {
  // Anything not served by the app itself is blocked
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());

  await page.route('**/api/frontpage/feed?**', (route) => {
    const url = new URL(route.request().url()).searchParams.get('url') ?? '';
    if (url === DEAD_URL) {
      return route.fulfill({ status: 502, json: { error: { kind: 'http', status: 404 } } });
    }
    return route.fulfill({
      status: 200,
      json: { url, finalUrl: url, movedTo: null, status: 200, xml: FIXTURES[url] ?? tinyFeed(url), fetchedAt: NOW },
    });
  });
}
