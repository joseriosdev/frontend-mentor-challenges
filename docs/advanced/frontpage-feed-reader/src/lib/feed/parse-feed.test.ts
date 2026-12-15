// @vitest-environment jsdom
// (DOMParser is a browser API: jsdom provides it for these tests)
import { describe, expect, it } from 'vitest';
import atomXml from '../../test/fixtures/atom.xml?raw';
import brokenXml from '../../test/fixtures/broken.xml?raw';
import rdfXml from '../../test/fixtures/rdf.xml?raw';
import rss2Xml from '../../test/fixtures/rss2.xml?raw';
import { normalizeItems } from './normalize.ts';
import { parseFeed } from './parse-feed.ts';

// ?raw: Vite inlines the file as a string (works in any test environment)
const FIXTURES: Record<string, string> = {
  'atom.xml': atomXml,
  'broken.xml': brokenXml,
  'rdf.xml': rdfXml,
  'rss2.xml': rss2Xml,
};
const fixture = (name: string) => FIXTURES[name];

function parsed(name: string, url: string) {
  const result = parseFeed(fixture(name), url);
  if (!result.ok) throw new Error(`expected ${name} to parse, got ${result.error}`);
  return result;
}

describe('parseFeed', () => {
  it('reads RSS 2.0: entities, missing fields, relative links, full content vs summary (unit test 1)', () => {
    const { feed, partial } = parsed('rss2.xml', 'https://example.com/feed/');
    expect(partial).toBe(false);
    expect(feed).toMatchObject({
      format: 'rss2',
      title: 'Example Frontend Blog',
      siteUrl: 'https://example.com/',
      description: 'Tips & tricks for the web.',
      iconUrl: 'https://example.com/icon.png',
      language: 'en-US',
    });
    expect(feed.items).toHaveLength(3);

    const [one, two, three] = feed.items;
    expect(one).toMatchObject({
      title: 'Don’t — stop', // "Don&amp;#8217;t &mdash; stop" in the XML
      link: 'https://example.com/posts/one/',
      author: 'Jane Doe',
      publishedAt: '2026-03-09T10:30:00.000Z',
      imageUrl: 'https://example.com/images/one.png',
    });
    expect(two).toMatchObject({
      link: 'https://example.com/posts/two/', // was "/posts/two/"
      author: 'Jane Doe', // was "jane@example.com (Jane Doe)"
      publishedAt: '2026-03-08T17:00:00.000Z', // 18:00 +0100
    });
    expect(three.publishedAt).toBeNull();
    expect(three.author).toBeUndefined();
    expect(three.link).toBeUndefined(); // "javascript:…" dropped: only http(s) links pass

    const { items, contents } = normalizeItems(feed, 'f1', '2026-03-10T12:00:00.000Z');
    expect(items[0].hasFullContent).toBe(true);
    expect(items[0].excerpt).toBe('A short summary of the first post.'); // WordPress tail removed
    expect(items[1].hasFullContent).toBe(false);
    expect(items[2]).toMatchObject({
      sortDate: '2026-03-10T12:00:00.000Z',
      excerpt: 'An escaped HTML summary.',
      link: 'https://example.com/', // no safe link of its own: falls back to the site
    });
    expect(contents).toHaveLength(3);
  });

  it('reads Atom 1.0 and RSS 1.0 / RDF (unit test 2)', () => {
    const atom = parsed('atom.xml', 'https://platform.example/feed.xml').feed;
    expect(atom).toMatchObject({
      format: 'atom',
      title: 'Example Platform Blog',
      siteUrl: 'https://platform.example/', // rel="alternate", not rel="self"
      description: 'Building a better web, together.',
      iconUrl: 'https://platform.example/favicon.ico',
      language: 'en',
    });
    expect(atom.items[0]).toMatchObject({
      title: 'Baseline newly available features', // type="html": tags removed
      link: 'https://platform.example/blog/baseline/',
      author: 'Rachel Andrew',
      publishedAt: '2026-03-10T06:45:00.000Z', // only <updated>, +01:00
    });
    expect(atom.items[0].contentHtml).toContain('<code>Baseline</code>');
    expect(atom.items[1]).toMatchObject({
      link: 'https://platform.example/blog/second/',
      publishedAt: '2026-03-01T12:00:00.000Z', // <published> wins over <updated>
    });

    const rdf = parsed('rdf.xml', 'https://old.example/rss').feed;
    expect(rdf.format).toBe('rss1');
    expect(rdf.items.map((i) => [i.title, i.author, i.publishedAt])).toEqual([
      ['First RDF item', 'Ada Lovelace', '2026-03-05T09:00:00.000Z'],
      ['Second RDF item', 'Grace Hopper', '2026-03-04T14:00:00.000Z'],
    ]);
  });

  it('recovers what it can from broken XML and rejects non-feeds (unit test 3)', () => {
    const broken = parseFeed(fixture('broken.xml'), 'https://broken.example/feed');
    expect(broken.ok).toBe(true);
    if (!broken.ok) return;
    expect(broken.partial).toBe(true);
    expect(broken.feed.title).toBe('Broken But Readable');
    expect(broken.feed.items.map((i) => [i.title, i.link])).toEqual([
      ['Tom & Jerry return', 'https://broken.example/1'], // bare "&" in the XML
      ['Second item survives', 'https://broken.example/2'],
    ]);

    expect(parseFeed('<html><body>Not a feed</body></html>', 'https://x.example/')).toEqual({
      ok: false,
      error: 'not-a-feed',
    });
    expect(parseFeed('', 'https://x.example/')).toEqual({ ok: false, error: 'unparseable' });
  });
});
