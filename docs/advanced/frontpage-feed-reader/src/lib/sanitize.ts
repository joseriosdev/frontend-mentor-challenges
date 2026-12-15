// Feed HTML → safe, tidy article HTML for the reader view.
//
// Feed content is written by strangers: it can carry <script>, inline event
// handlers, forms, iframes, tracking pixels and layout markup. DOMPurify does
// the security part with an ALLOW-list (anything not listed is dropped, so
// nothing we forgot can slip through). Then a pass over the DOM fixes what is
// safe but wrong for this page: relative URLs, heading levels, lazy images,
// links that should open in a new tab, code blocks you can scroll by keyboard.

import DOMPurify from 'dompurify';

const ALLOWED_TAGS = [
  'p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'pre', 'code', 'kbd', 'samp', 'var', 'blockquote', 'q', 'cite',
  'figure', 'figcaption', 'img', 'picture', 'source', 'video',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption',
  'a', 'em', 'strong', 'b', 'i', 'u', 's', 'del', 'ins', 'sub', 'sup', 'small', 'mark', 'abbr', 'time',
  'span', 'div', 'details', 'summary',
];

const ALLOWED_ATTR = [
  'href', 'src', 'srcset', 'sizes', 'alt', 'title', 'width', 'height', 'controls', 'poster',
  'datetime', 'colspan', 'rowspan', 'scope', 'lang', 'dir', 'type', 'media', 'start', 'reversed',
];

/** Known feed trackers: invisible images that report every read back to someone. */
const TRACKER_PATTERNS = [/medium\.com\/_\/stat/i, /feeds\.feedburner\.com\/~r/i, /feedburner\.com\/~ff/i, /\/pixel(\.gif|\.png)?(\?|$)/i];

export function cleanArticleHtml(html: string, baseUrl: string): string {
  const body = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    RETURN_DOM: true, // a <body> to keep working on, no second parse
  });
  if (!body) return '';

  resolveUrls(body, baseUrl);
  removeTrackingPixels(body);
  shiftHeadings(body);

  for (const img of body.querySelectorAll('img')) {
    img.setAttribute('loading', 'lazy');
    img.setAttribute('decoding', 'async');
    // No alt = decorative for screen readers (the statement page says so)
    if (!img.hasAttribute('alt')) img.setAttribute('alt', '');
  }
  for (const link of body.querySelectorAll('a[href]')) {
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener noreferrer');
  }
  for (const video of body.querySelectorAll('video')) video.setAttribute('controls', '');
  // A code block that scrolls sideways must be reachable by keyboard to scroll it
  for (const pre of body.querySelectorAll('pre')) {
    pre.setAttribute('tabindex', '0');
    pre.setAttribute('role', 'region');
    pre.setAttribute('aria-label', 'Code');
  }
  for (const table of body.querySelectorAll('table')) {
    const wrapper = body.ownerDocument.createElement('div');
    wrapper.className = 'tableScroll';
    wrapper.setAttribute('tabindex', '0');
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', 'Table');
    table.replaceWith(wrapper);
    wrapper.append(table);
  }
  return body.innerHTML;
}

/** Relative src/href/srcset → absolute, against the article's own URL. */
function resolveUrls(root: Element, baseUrl: string): void {
  for (const el of root.querySelectorAll('[href], [src], [poster]')) {
    for (const name of ['href', 'src', 'poster']) {
      const value = el.getAttribute(name);
      if (value === null) continue;
      const absolute = toAbsolute(value, baseUrl);
      if (absolute) el.setAttribute(name, absolute);
      else el.removeAttribute(name);
    }
  }
  for (const el of root.querySelectorAll('[srcset]')) {
    const candidates = el
      .getAttribute('srcset')!
      .split(',')
      .map((candidate) => {
        const [url, descriptor] = candidate.trim().split(/\s+/, 2);
        const absolute = url ? toAbsolute(url, baseUrl) : null;
        return absolute ? [absolute, descriptor].filter(Boolean).join(' ') : null;
      })
      .filter(Boolean);
    if (candidates.length) el.setAttribute('srcset', candidates.join(', '));
    else el.removeAttribute('srcset');
  }
}

function toAbsolute(value: string, baseUrl: string): string | null {
  try {
    const url = new URL(value, baseUrl || undefined);
    return url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:' ? url.href : null;
  } catch {
    return null;
  }
}

function removeTrackingPixels(root: Element): void {
  for (const img of root.querySelectorAll('img')) {
    const width = Number(img.getAttribute('width'));
    const height = Number(img.getAttribute('height'));
    const tiny = width > 0 && width <= 2 && height > 0 && height <= 2;
    const src = img.getAttribute('src') ?? '';
    if (tiny || TRACKER_PATTERNS.some((pattern) => pattern.test(src))) img.remove();
  }
}

/** The page h1 is the article title, so the article's own headings start at h2. */
function shiftHeadings(root: Element): void {
  const headings = [...root.querySelectorAll<HTMLHeadingElement>('h1, h2, h3, h4, h5, h6')];
  if (headings.length === 0) return;
  const top = Math.min(...headings.map((h) => Number(h.tagName[1])));
  const offset = 2 - top;
  if (offset === 0) return;
  for (const heading of headings) {
    const level = Math.min(6, Math.max(2, Number(heading.tagName[1]) + offset));
    const replacement = root.ownerDocument.createElement(`h${level}`);
    replacement.append(...heading.childNodes);
    heading.replaceWith(replacement);
  }
}
