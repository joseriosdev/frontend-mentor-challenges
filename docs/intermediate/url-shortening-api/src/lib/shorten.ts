import { ERROR_MESSAGES } from './messages';
import type { ShortenResult } from './types';

/**
 * is.gd adapter. The rest of the app only knows `shortenUrl()` and `ShortenResult`,
 * so switching to another shortening API only changes this file.
 * Docs: https://is.gd/apishorteningreference.php
 */
export const IS_GD_ENDPOINT = 'https://is.gd/create.php';
export const TIMEOUT_MS = 10_000;

/** Builds the GET request URL. URLSearchParams encodes "&", "?" and "=" inside the long URL. */
export function buildShortenRequestUrl(url: string): string {
  const request = new URL(IS_GD_ENDPOINT);
  request.searchParams.set('format', 'json');
  request.searchParams.set('url', url);
  return request.href;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Maps is.gd's JSON (success or error, both sent with HTTP 200) to the app's own result. */
export function parseShortenResponse(json: unknown): ShortenResult {
  if (!isRecord(json)) return { ok: false, message: ERROR_MESSAGES.unavailable };

  if (typeof json.shorturl === 'string' && json.shorturl !== '') {
    return { ok: true, shortUrl: json.shorturl };
  }

  switch (json.errorcode) {
    case 1: // problem with the long URL (invalid or blacklisted)
    case 2: // problem with a custom short URL (not used, same advice)
      return { ok: false, message: ERROR_MESSAGES.rejected };
    case 3: // rate limit
      return { ok: false, message: ERROR_MESSAGES.rateLimited };
    default: // 4 = service error, or an unexpected shape
      return { ok: false, message: ERROR_MESSAGES.unavailable };
  }
}

/**
 * Calls is.gd. `fetchFn` is injected so tests can pass a fake.
 * Never throws: every failure becomes `{ ok: false, message }`.
 */
export async function shortenUrl(url: string, fetchFn: typeof fetch = fetch): Promise<ShortenResult> {
  try {
    const response = await fetchFn(buildShortenRequestUrl(url), {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // Read the body whatever the status: is.gd reports its errors in the JSON.
    // A body that isn't JSON (an HTML error page) means the service is down.
    const body: unknown = await response.json().catch(() => null);
    return parseShortenResponse(body);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      return { ok: false, message: ERROR_MESSAGES.timeout };
    }
    // fetch rejects with a TypeError when offline or blocked (DNS, CORS)
    return { ok: false, message: ERROR_MESSAGES.network };
  }
}
