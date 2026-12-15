import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeFeedBytes, detectCharset } from './charset.ts';

// "<?xml … encoding="windows-1252"?> … Caf<0xE9> Notes … It<0x92>s here …"
const cp1252 = new Uint8Array(readFileSync(new URL('../src/test/fixtures/windows-1252.bin', import.meta.url)));

describe('decodeFeedBytes / detectCharset (unit test 5)', () => {
  it('picks the charset from BOM, header or prolog and decodes Windows-1252 and UTF-8 correctly', () => {
    // Header says ISO-8859-1, which browsers (and TextDecoder) treat as Windows-1252
    const fromHeader = decodeFeedBytes(cp1252, 'text/xml; charset=ISO-8859-1');
    expect(fromHeader.charset).toBe('windows-1252');
    expect(fromHeader.text).toContain('Café Notes');
    expect(fromHeader.text).toContain('It’s here');

    // No charset in the header: the XML prolog decides
    expect(detectCharset('text/xml', cp1252)).toBe('windows-1252');
    expect(decodeFeedBytes(cp1252, 'text/xml').text).toContain('It’s here');

    // Header lies (says UTF-8) but the bytes are not valid UTF-8: fall back
    const mislabelled = decodeFeedBytes(cp1252, 'application/rss+xml; charset=utf-8');
    expect(mislabelled.charset).toBe('windows-1252');
    expect(mislabelled.text).toContain('Café');

    // A UTF-8 byte order mark wins over a wrong header, and is stripped
    const utf8 = new TextEncoder().encode('<rss><channel><title>Café ’</title></channel></rss>');
    const withBom = new Uint8Array([0xef, 0xbb, 0xbf, ...utf8]);

    expect(detectCharset('text/xml; charset=windows-1252', withBom)).toBe('utf-8');
    const { text } = decodeFeedBytes(withBom, 'text/xml; charset=windows-1252');
    expect(text.startsWith('<rss>')).toBe(true); // the BOM character is gone
    expect(text).toContain('Café ’');
  });
});
