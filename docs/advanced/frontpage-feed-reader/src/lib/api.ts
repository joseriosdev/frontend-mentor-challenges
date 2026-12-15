// Client side of the feed proxy. Never throws: every outcome is a FetchResult,
// so callers handle errors with a switch instead of try/catch.

import type { FetchErrorKind, FetchResult } from './types.ts';

/** Absolute path: the same origin serves it in dev, preview, netlify dev and production. */
export const FEED_ENDPOINT = '/api/frontpage/feed';

const PROXY_KINDS = new Set<FetchErrorKind>([
  'invalid-url', 'blocked', 'rate-limited', 'timeout', 'network', 'http', 'not-xml', 'too-large',
]);

export async function fetchFeed(
  url: string,
  fetchFn: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<FetchResult> {
  let response: Response;
  try {
    response = await fetchFn(`${FEED_ENDPOINT}?url=${encodeURIComponent(url)}`, { signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error; // caller cancelled
    return { ok: false, kind: 'proxy-unavailable' }; // offline, or our own server unreachable
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    // Not JSON: no proxy behind this URL (e.g. a static host without functions)
    return { ok: false, kind: 'proxy-unavailable' };
  }

  if (response.ok && isSuccess(body)) {
    return {
      ok: true,
      xml: body.xml,
      finalUrl: body.finalUrl,
      permanentRedirect: body.permanentRedirect,
      fetchedAt: body.fetchedAt,
    };
  }

  const error = (body as { error?: { kind?: unknown; status?: unknown } } | null)?.error;
  if (error && PROXY_KINDS.has(error.kind as FetchErrorKind)) {
    return {
      ok: false,
      kind: error.kind as FetchErrorKind,
      ...(typeof error.status === 'number' ? { status: error.status } : {}),
    };
  }
  return { ok: false, kind: 'proxy-unavailable' };
}

function isSuccess(
  body: unknown,
): body is { xml: string; finalUrl: string; permanentRedirect: boolean; fetchedAt: string } {
  const b = body as Record<string, unknown> | null;
  return (
    typeof b?.xml === 'string' &&
    typeof b.finalUrl === 'string' &&
    typeof b.permanentRedirect === 'boolean' &&
    typeof b.fetchedAt === 'string'
  );
}
