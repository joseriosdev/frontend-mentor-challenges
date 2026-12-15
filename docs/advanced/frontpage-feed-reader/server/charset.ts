// Turns the raw bytes of a feed into a JS string. Pure.
//
// A server sends bytes, not text. Which characters those bytes mean depends on
// the encoding ("charset"). Most feeds are UTF-8, but older ones still use
// ISO-8859-1 or Windows-1252, where one byte = one character (0x92 is ’ and
// 0xE9 is é). Decoding those as UTF-8 gives "Caf�". We find the right
// charset, in the order the XML-over-HTTP rules use (RFC 7303):
//   1. a byte order mark (BOM) at the very start
//   2. the charset parameter of the Content-Type header
//   3. the encoding="…" attribute in the XML prolog (<?xml …?>)
//   4. UTF-8, the XML default

/** Labels browsers decode with the Windows-1252 table (WHATWG Encoding Standard). */
const WINDOWS_1252_ALIASES = new Set([
  'iso-8859-1',
  'iso8859-1',
  'iso_8859-1',
  'latin1',
  'latin-1',
  'l1',
  'us-ascii',
  'ascii',
  'cp1252',
  'windows-1252',
]);

export function detectCharset(contentType: string | null, bytes: Uint8Array): string {
  // 1. BOM
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return 'utf-8';
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return 'utf-16be';
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return 'utf-16le';

  // 2. Content-Type: text/xml; charset=ISO-8859-1
  const fromHeader = contentType?.match(/charset\s*=\s*["']?([\w.:-]+)/i)?.[1];
  if (fromHeader) return normalizeLabel(fromHeader);

  // 3. <?xml version="1.0" encoding="windows-1252"?> (read the start as ASCII)
  const head = String.fromCharCode(...bytes.subarray(0, 200));
  const fromProlog = head.match(/^\s*<\?xml[^>]*\bencoding\s*=\s*["']([\w.:-]+)["']/i)?.[1];
  if (fromProlog) return normalizeLabel(fromProlog);

  // 4. Default
  return 'utf-8';
}

function normalizeLabel(label: string): string {
  const lower = label.trim().toLowerCase();
  if (WINDOWS_1252_ALIASES.has(lower)) return 'windows-1252';
  if (lower === 'utf8') return 'utf-8';
  try {
    new TextDecoder(lower); // throws RangeError for labels it doesn't know
    return lower;
  } catch {
    return 'utf-8';
  }
}

export function decodeFeedBytes(
  bytes: Uint8Array,
  contentType: string | null,
): { text: string; charset: string } {
  const charset = detectCharset(contentType, bytes);

  if (charset === 'utf-8') {
    try {
      // fatal: throw on invalid UTF-8 instead of inserting � characters
      return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), charset };
    } catch {
      // Real-world quirk: a feed labelled UTF-8 that is really Windows-1252.
      // Every byte sequence is valid Windows-1252, so this never fails.
      return { text: new TextDecoder('windows-1252').decode(bytes), charset: 'windows-1252' };
    }
  }

  // TextDecoder drops a matching BOM by itself (ignoreBOM defaults to false)
  return { text: new TextDecoder(charset).decode(bytes), charset };
}
