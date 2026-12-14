import { describe, expect, it } from 'vitest';
import { ERROR_MESSAGES } from './messages';
import { buildShortenRequestUrl, parseShortenResponse } from './shorten';

describe('buildShortenRequestUrl', () => {
  it('encodes the long URL so its own query string stays part of it', () => {
    expect(buildShortenRequestUrl('https://example.com/a?b=1&c=2')).toBe(
      'https://is.gd/create.php?format=json&url=https%3A%2F%2Fexample.com%2Fa%3Fb%3D1%26c%3D2',
    );
  });
});

describe('parseShortenResponse', () => {
  it('maps success, a rate-limit error and an unknown shape', () => {
    expect(parseShortenResponse({ shorturl: 'https://is.gd/abc' })).toEqual({
      ok: true,
      shortUrl: 'https://is.gd/abc',
    });
    expect(parseShortenResponse({ errorcode: 3, errormessage: 'Rate limit exceeded' })).toEqual({
      ok: false,
      message: ERROR_MESSAGES.rateLimited,
    });
    expect(parseShortenResponse({})).toEqual({ ok: false, message: ERROR_MESSAGES.unavailable });
  });
});
