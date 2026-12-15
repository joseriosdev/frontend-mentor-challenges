// Entity and text helpers for feed content.
//
// XML only knows 5 named entities (&amp; &lt; &gt; &quot; &apos;). Feeds are
// often written by HTML tools and contain &mdash; or &nbsp;, which make a
// strict XML parser fail. They also contain double-escaped text such as
// "Don&amp;#8217;t", which the XML parser turns into "Don&#8217;t".
//
// fixXmlEntities, decodeEntities and cleanTitle are pure string functions;
// textFromHtml and toExcerpt need a DOM (DOMParser), like the parser itself.

const XML_ENTITIES = new Set(['amp', 'lt', 'gt', 'quot', 'apos']);

/** HTML named entities seen in real feeds → Unicode code point. */
const HTML_ENTITIES: Record<string, number> = {
  nbsp: 160, iexcl: 161, cent: 162, pound: 163, yen: 165, sect: 167, copy: 169,
  laquo: 171, reg: 174, deg: 176, plusmn: 177, middot: 183, raquo: 187,
  frac12: 189, times: 215, divide: 247, szlig: 223,
  agrave: 224, aacute: 225, acirc: 226, auml: 228, ccedil: 231, egrave: 232,
  eacute: 233, ecirc: 234, iacute: 237, ntilde: 241, oacute: 243, ouml: 246,
  uacute: 250, uuml: 252, Eacute: 201,
  ndash: 8211, mdash: 8212, lsquo: 8216, rsquo: 8217, sbquo: 8218,
  ldquo: 8220, rdquo: 8221, bdquo: 8222, dagger: 8224, bull: 8226,
  hellip: 8230, prime: 8242, euro: 8364, trade: 8482, larr: 8592, rarr: 8594,
  hearts: 9829,
};

const BARE_AMPERSAND = /&(?!(?:#\d+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);)/g;
const NAMED_ENTITY = /&([a-zA-Z][a-zA-Z0-9]*);/g;
const CDATA = /(<!\[CDATA\[[\s\S]*?\]\]>)/;

/**
 * Makes feed text parseable as XML: HTML named entities become numeric
 * references (&mdash; → &#8212;), unknown ones are escaped so they show as
 * written, and a bare "&" becomes "&amp;". CDATA sections are left untouched
 * (their content is literal text, entities are not parsed there).
 */
export function fixXmlEntities(xml: string): string {
  return xml
    .split(CDATA)
    .map((part, i) => {
      if (i % 2 === 1) return part; // a CDATA section
      return part.replace(BARE_AMPERSAND, '&amp;').replace(NAMED_ENTITY, (whole, name: string) => {
        if (XML_ENTITIES.has(name)) return whole;
        const code = HTML_ENTITIES[name];
        return code ? `&#${code};` : `&amp;${name};`;
      });
    })
    .join('');
}

/** Decodes &name; &#123; &#x1F; references in plain text. Leaves "<" alone. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#\d+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g, (whole, ref: string) => {
    if (ref[0] === '#') {
      const code = ref[1] === 'x' || ref[1] === 'X' ? parseInt(ref.slice(2), 16) : parseInt(ref.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    const named = { amp: 38, lt: 60, gt: 62, quot: 34, apos: 39, ...HTML_ENTITIES }[ref];
    return named ? String.fromCodePoint(named) : whole;
  });
}

// Formatting tags that sometimes appear inside titles; anything else
// (e.g. "Styling the <dialog> element") is real text and is kept.
const INLINE_TAGS = /<\/?(em|strong|b|i|u|code|span|mark|small|sup|sub)(\s[^>]*)?>/gi;

/** Title text as shown in the UI: entities decoded, formatting tags removed. */
export function cleanTitle(raw: string): string {
  // Decode twice: "Don&amp;#8217;t" arrives here as "Don&#8217;t"
  const decoded = decodeEntities(decodeEntities(raw));
  return decoded.replace(INLINE_TAGS, '').replace(/\s+/g, ' ').trim();
}

/** Visible text of an HTML fragment, with spaces between blocks. Needs a DOM. */
export function textFromHtml(html: string): string {
  const spaced = html.replace(/<(\/(p|div|li|h[1-6]|blockquote|tr|td|pre|figcaption)|br\s*\/?)>/gi, '$& ');
  const doc = new DOMParser().parseFromString(spaced, 'text/html');
  doc.querySelectorAll('script, style, noscript').forEach((el) => el.remove());
  return (doc.body?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

// Boilerplate that feeds append to every summary
const SUMMARY_TAILS = [
  /\s*The post .+ appeared first on .+\.?$/i, // WordPress (CSS-Tricks, Smashing…)
  /\s*Continue reading on .+$/i, // Medium (UX Collective)
  /\s*(Read more|Continue reading)\s*(»|→|…)?$/i,
];
// Hacker News descriptions are only metadata lines
// (no \b before "#": there is no word boundary between a space and "#")
const HN_LINES = /(?:^|\s)(Article URL|Comments URL|Points|# Comments):\s*\S*/gi;

/** Short plain-text preview of an item: max `max` characters, cut at a word. */
export function toExcerpt(html: string | undefined, max = 280): string {
  if (!html) return '';
  let text = textFromHtml(html).replace(HN_LINES, '').replace(/\s+/g, ' ').trim();
  for (const tail of SUMMARY_TAILS) text = text.replace(tail, '');
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–—-]+$/, '')}…`;
}
