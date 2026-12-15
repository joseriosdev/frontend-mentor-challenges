// parseFeed(): RSS 2.0, Atom 1.0 and RSS 1.0 (RDF) → one ParsedFeed shape.
//
// Adapter pattern: nothing outside src/lib/feed/ knows which format a feed
// uses. Runs in the browser with the built-in DOMParser (tests use jsdom).
//
// Strategy:
//   1. fixXmlEntities() so HTML entities don't break the strict XML parser
//   2. parse as XML; on a <parsererror>, re-parse with the lenient HTML parser
//      ("partial" mode: keeps whatever is readable up to the break)
//   3. detect the format from the root element, map the fields (spec §9)

import type { FeedFormat, ParsedFeed, ParsedItem, ParseResult } from '../types.ts';
import { parseFeedDate } from './dates.ts';
import { cleanTitle, decodeEntities, fixXmlEntities, textFromHtml } from './entities.ts';

export function parseFeed(xml: string, feedUrl: string): ParseResult {
  if (!xml.trim()) return { ok: false, error: 'unparseable' };

  const fixed = fixXmlEntities(xml.replace(/^﻿/, ''));
  const parser = new DOMParser();

  // 1. Strict XML
  const xmlDoc = parser.parseFromString(fixed, 'application/xml');
  if (xmlDoc.getElementsByTagName('parsererror').length === 0) {
    const root = xmlDoc.documentElement;
    const format = formatOf(root);
    if (!format) return { ok: false, error: 'not-a-feed' };
    return { ok: true, feed: readFeed(root, format, feedUrl), partial: false };
  }

  // 2. Broken XML: the HTML parser never fails, it repairs what it can
  const htmlDoc = parser.parseFromString(fixed, 'text/html');
  const root =
    htmlDoc.getElementsByTagName('rss')[0] ??
    htmlDoc.getElementsByTagName('feed')[0] ??
    htmlDoc.getElementsByTagName('rdf:rdf')[0];
  const format = root && formatOf(root);
  if (!root || !format) return { ok: false, error: 'unparseable' };

  const feed = readFeed(root, format, feedUrl);
  if (feed.items.length === 0 && !feed.title) return { ok: false, error: 'unparseable' };
  return { ok: true, feed, partial: true };
}

function formatOf(root: Element): FeedFormat | null {
  const name = root.tagName.toLowerCase();
  if (name === 'rss') return 'rss2';
  if (name === 'feed' || name === 'atom:feed') return 'atom';
  if (name === 'rdf:rdf') return 'rss1';
  return null;
}

// ── Element helpers ────────────────────────────────────────────────────────
// Matched by qualified name ("content:encoded"), lowercased. That works both
// for XML documents (tagName keeps the prefix and case) and for the HTML
// fallback (no namespaces there, the tag name is the whole "prefix:name").

const nameOf = (el: Element) => el.tagName.toLowerCase();

function child(el: Element | undefined, ...names: string[]): Element | undefined {
  if (!el) return undefined;
  for (const name of names) {
    for (const c of Array.from(el.children)) if (nameOf(c) === name) return c;
  }
  return undefined;
}

function childrenNamed(el: Element, ...names: string[]): Element[] {
  return Array.from(el.children).filter((c) => names.includes(nameOf(c)));
}

/** Element text; in HTML fallback mode CDATA becomes a comment, read that too. */
function text(el: Element | undefined): string {
  if (!el) return '';
  const value = el.textContent?.trim() ?? '';
  if (value) return value;
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === 8 /* COMMENT_NODE */) {
      const data = (node as Comment).data;
      if (data.startsWith('[CDATA[')) return data.slice(7).replace(/]]$/, '').trim();
    }
  }
  return '';
}

/** Atom/XHTML content: type="xhtml" carries markup as child elements. */
function htmlOf(el: Element | undefined): string {
  if (!el) return '';
  if (el.getAttribute('type') === 'xhtml') {
    const wrapper = el.firstElementChild;
    return (wrapper?.innerHTML ?? el.innerHTML).trim();
  }
  return text(el);
}

/**
 * Resolves a feed URL against the base and keeps it only if it is http(s).
 * Feed XML is untrusted input: a `javascript:` or `data:` link must never
 * reach an href, an img src or window.open anywhere in the app. Checking it
 * here, where the data comes in, makes every screen safe without its own check.
 */
function absolute(href: string | null | undefined, base: string): string | undefined {
  const value = href?.trim();
  if (!value) return undefined;
  try {
    const url = new URL(value, base);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** <link>url</link>; in HTML mode <link> is a void tag and the URL follows it. */
function rssLink(el: Element | undefined): string {
  if (!el) return '';
  const value = text(el);
  if (value) return value;
  const next = el.nextSibling;
  return next && next.nodeType === 3 /* TEXT_NODE */ ? (next.textContent ?? '').trim() : '';
}

/** Atom <link rel="alternate" href> (a missing rel means alternate). */
function atomLink(el: Element, rel = 'alternate'): string | undefined {
  const links = childrenNamed(el, 'link', 'atom:link');
  const match =
    links.find((l) => (l.getAttribute('rel') ?? 'alternate') === rel && /html/.test(l.getAttribute('type') ?? 'html')) ??
    links.find((l) => (l.getAttribute('rel') ?? 'alternate') === rel);
  return match?.getAttribute('href') ?? undefined;
}

/** "jane@example.com (Jane Doe)" → "Jane Doe" */
function personName(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) return undefined;
  return value.match(/\(([^)]+)\)/)?.[1]?.trim() ?? value;
}

function firstImage(html: string | undefined, base: string): string | undefined {
  const src = html?.match(/<img[^>]+?src\s*=\s*["']([^"']+)["']/i)?.[1];
  return absolute(src && decodeEntities(src), base);
}

function mediaImage(item: Element, base: string): string | undefined {
  const enclosure = childrenNamed(item, 'enclosure').find((e) => /^image\//.test(e.getAttribute('type') ?? ''));
  if (enclosure) return absolute(enclosure.getAttribute('url'), base);

  const media = childrenNamed(item, 'media:content').find(
    (m) => m.getAttribute('medium') === 'image' || /^image\//.test(m.getAttribute('type') ?? ''),
  );
  if (media) return absolute(media.getAttribute('url'), base);

  const thumb = child(item, 'media:thumbnail') ?? child(child(item, 'media:group'), 'media:thumbnail');
  if (thumb) return absolute(thumb.getAttribute('url'), base);

  const atomEnclosure = childrenNamed(item, 'link').find(
    (l) => l.getAttribute('rel') === 'enclosure' && /^image\//.test(l.getAttribute('type') ?? ''),
  );
  return absolute(atomEnclosure?.getAttribute('href'), base);
}

// ── Format readers ─────────────────────────────────────────────────────────

function readFeed(root: Element, format: FeedFormat, feedUrl: string): ParsedFeed {
  return format === 'atom' ? readAtom(root, feedUrl) : readRss(root, format, feedUrl);
}

function readRss(root: Element, format: FeedFormat, feedUrl: string): ParsedFeed {
  const channel = child(root, 'channel');
  const siteUrl = absolute(rssLink(child(channel, 'link')), feedUrl);
  const base = siteUrl ?? feedUrl;

  // RSS 2.0 nests <item> in <channel>; RSS 1.0 puts them next to it.
  // getElementsByTagName finds both, also after an HTML-mode repair.
  const items = Array.from(root.getElementsByTagName('item')).map((item): ParsedItem => {
    const contentHtml = text(child(item, 'content:encoded')) || undefined;
    const summaryHtml = text(child(item, 'description')) || undefined;
    const guid = text(child(item, 'guid')) || item.getAttribute('rdf:about') || undefined;
    return {
      guid,
      link: absolute(rssLink(child(item, 'link')), base) ?? (isUrl(guid) ? guid : undefined),
      title: cleanTitle(text(child(item, 'title'))),
      author: personName(text(child(item, 'author', 'dc:creator'))),
      publishedAt: parseFeedDate(text(child(item, 'pubdate', 'dc:date'))),
      contentHtml,
      summaryHtml,
      imageUrl: mediaImage(item, base) ?? firstImage(contentHtml ?? summaryHtml, base),
    };
  });

  return {
    format,
    title: cleanTitle(text(child(channel, 'title'))),
    siteUrl,
    description: cleanTitle(text(child(channel, 'description'))) || undefined,
    iconUrl: absolute(text(child(child(channel, 'image') ?? child(root, 'image'), 'url')), base),
    language: text(child(channel, 'language', 'dc:language')) || undefined,
    items: items.filter(hasIdentity),
  };
}

function readAtom(root: Element, feedUrl: string): ParsedFeed {
  const siteUrl = absolute(atomLink(root), feedUrl);
  const base = siteUrl ?? feedUrl;

  const items = Array.from(root.getElementsByTagName('entry')).map((entry): ParsedItem => {
    const titleEl = child(entry, 'title');
    const rawTitle = htmlOf(titleEl);
    const contentHtml = htmlOf(child(entry, 'content')) || undefined;
    const summaryHtml = htmlOf(child(entry, 'summary')) || undefined;
    return {
      guid: text(child(entry, 'id')) || undefined,
      link: absolute(atomLink(entry), base),
      title: titleEl?.getAttribute('type') === 'html' ? cleanTitle(textFromHtml(rawTitle)) : cleanTitle(rawTitle),
      author: text(child(child(entry, 'author'), 'name')) || undefined,
      publishedAt: parseFeedDate(text(child(entry, 'published', 'updated'))),
      contentHtml,
      summaryHtml,
      imageUrl: mediaImage(entry, base) ?? firstImage(contentHtml ?? summaryHtml, base),
    };
  });

  return {
    format: 'atom',
    title: cleanTitle(htmlOf(child(root, 'title'))),
    siteUrl,
    description: cleanTitle(htmlOf(child(root, 'subtitle'))) || undefined,
    iconUrl: absolute(text(child(root, 'icon', 'logo')), base),
    language: root.getAttribute('xml:lang') ?? undefined,
    items: items.filter(hasIdentity),
  };
}

function hasIdentity(item: ParsedItem): boolean {
  return Boolean(item.title || item.link);
}

function isUrl(value: string | undefined): value is string {
  return !!value && /^https?:\/\//i.test(value);
}
