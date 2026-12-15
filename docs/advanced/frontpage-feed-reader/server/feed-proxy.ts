// The feed proxy: GET /api/frontpage/feed?url=<feed URL>
//
// Browsers can't read most feeds directly (the sites send no CORS header), so
// this runs on the server, fetches the feed and returns its XML as text in JSON.
// It only uses web-standard Request/Response/fetch, so the same function runs
// as a Netlify Function (netlify/functions/feed.mts) and inside the Vite dev
// and preview servers (server/vite-feed-proxy.ts).
//
// Everything with side effects (network, clock, rate limit state) comes in
// through `deps`, so the handler can be tested with fakes.

import { decodeFeedBytes } from './charset.ts';
import type { RateLimiter } from './rate-limit.ts';
import { parseTargetUrl } from './url-guard.ts';

export const FEED_PROXY_PATH = '/api/frontpage/feed';

export type ProxyErrorKind =
  | 'invalid-url'
  | 'blocked'
  | 'rate-limited'
  | 'timeout'
  | 'network'
  | 'http'
  | 'not-xml'
  | 'too-large';

export interface ProxySuccess {
  url: string;
  /** Where the XML actually came from, after every redirect (base for relative links) */
  finalUrl: string;
  /** The feed's new address when it moved permanently, else null (see the redirect loop) */
  movedTo: string | null;
  status: number;
  xml: string;
  fetchedAt: string;
}

export interface ProxyError {
  error: { kind: ProxyErrorKind; status?: number; message: string };
}

export interface ProxyDeps {
  fetchFn: typeof fetch;
  now: () => number;
  limiter: RateLimiter;
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
}

const USER_AGENT =
  'FrontpageReader/1.0 (+https://josechallenges.netlify.app/advanced/frontpage-feed-reader/dist/)';
const ACCEPT =
  'application/rss+xml, application/atom+xml, application/rdf+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5';

export async function handleFeedRequest(request: Request, deps: ProxyDeps): Promise<Response> {
  const { fetchFn, now, limiter, timeoutMs = 10_000, maxBytes = 5 * 1024 * 1024, maxRedirects = 5 } = deps;

  if (request.method !== 'GET') {
    return new Response(null, { status: 405, headers: { Allow: 'GET' } });
  }

  // 1. Validate the target URL
  const raw = new URL(request.url).searchParams.get('url');
  const target = parseTargetUrl(raw);
  if (!target.ok) {
    return errorResponse(400, target.kind, undefined,
      target.kind === 'blocked' ? 'This address is not allowed.' : 'This is not a valid http(s) address.');
  }

  // 2. Rate limit per client
  const waitMs = limiter.take(clientIp(request));
  if (waitMs > 0) {
    return errorResponse(429, 'rate-limited', undefined, 'Too many requests. Try again shortly.', {
      'Retry-After': String(Math.ceil(waitMs / 1000)),
    });
  }

  // 3. Fetch, following redirects by hand (one timeout for the whole chain)
  const signal = AbortSignal.timeout(timeoutMs);
  // Only an unbroken run of permanent hops from the start means "the feed
  // moved": 301 → 302 → feed has moved to the 302's URL, which is itself only
  // temporary, so the address to remember is the 301's target, not the end.
  let current = target.url;
  let movedTo: URL | null = null;
  let stillPermanent = true;
  let response: Response;

  try {
    for (let hop = 0; ; hop++) {
      response = await fetchFn(current, {
        redirect: 'manual',
        signal,
        headers: { 'User-Agent': USER_AGENT, Accept: ACCEPT },
      });

      const location = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && location) {
        if (hop >= maxRedirects) {
          return errorResponse(502, 'network', undefined, 'The site redirected too many times.');
        }
        const next = parseTargetUrl(new URL(location, current).href);
        if (!next.ok) {
          return errorResponse(400, next.kind, undefined, 'The feed redirected to an address that is not allowed.');
        }
        stillPermanent &&= response.status === 301 || response.status === 308;
        if (stillPermanent) movedTo = next.url;
        await response.body?.cancel();
        current = next.url;
        continue;
      }
      break;
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return errorResponse(504, 'timeout', undefined, 'The site took too long to answer.');
    }
    return errorResponse(502, 'network', undefined, 'The site could not be reached.');
  }

  if (!response.ok) {
    await response.body?.cancel();
    return errorResponse(502, 'http', response.status, `The site answered with an error (${response.status}).`);
  }

  // 4. Read the body (capped), decode it, check it looks like a feed
  let bytes: Uint8Array;
  try {
    const read = await readCapped(response, maxBytes);
    if (!read) return errorResponse(413, 'too-large', undefined, 'The feed is too large.');
    bytes = read;
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return errorResponse(504, 'timeout', undefined, 'The site took too long to answer.');
    }
    return errorResponse(502, 'network', undefined, 'The download was interrupted.');
  }

  const { text } = decodeFeedBytes(bytes, response.headers.get('content-type'));
  if (!looksLikeFeed(text)) {
    return errorResponse(422, 'not-xml', undefined, 'This address returns a web page, not a feed.');
  }

  // 5. Success: cacheable for 5 min in browsers, 15 min at Netlify's CDN
  const body: ProxySuccess = {
    url: target.url.href,
    finalUrl: current.href,
    movedTo: movedTo?.href ?? null,
    status: response.status,
    xml: text,
    fetchedAt: new Date(now()).toISOString(),
  };
  return Response.json(body, {
    status: 200,
    headers: {
      'Cache-Control': 'public, max-age=300',
      'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=900, stale-while-revalidate=86400',
    },
  });
}

/** True when the start of the document contains an RSS, Atom or RDF root element. */
export function looksLikeFeed(text: string): boolean {
  const head = text.slice(0, 4096);
  if (/^\s*(<!doctype\s+html|<html[\s>])/i.test(head)) return false;
  return /<(rss|feed|rdf:RDF)[\s>]/i.test(head);
}

function clientIp(request: Request): string {
  return (
    request.headers.get('x-nf-client-connection-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    'unknown'
  );
}

/** Reads the whole body, or returns null as soon as it grows past `maxBytes`. */
async function readCapped(response: Response, maxBytes: number): Promise<Uint8Array | null> {
  const declared = Number(response.headers.get('content-length'));
  if (declared > maxBytes) {
    await response.body?.cancel();
    return null;
  }
  if (!response.body) return new Uint8Array();

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

function errorResponse(
  status: number,
  kind: ProxyErrorKind,
  upstreamStatus: number | undefined,
  message: string,
  headers: Record<string, string> = {},
): Response {
  const body: ProxyError = {
    error: upstreamStatus === undefined ? { kind, message } : { kind, status: upstreamStatus, message },
  };
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}
