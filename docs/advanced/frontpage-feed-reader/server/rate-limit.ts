// A sliding-window rate limiter kept in memory. Pure apart from its own state:
// the clock is injected, so tests can move time forward by hand.
//
// On Netlify each warm function instance has its own copy, so this is "basic"
// rate limiting as the brief asks: it stops one client hammering the proxy, the
// CDN cache (see feed-proxy.ts) does most of the protection of feed sources.

export interface RateLimiter {
  /** Records a request for `key`; returns how many ms to wait, or 0 if allowed. */
  take(key: string): number;
}

interface Options {
  limit: number;
  windowMs: number;
  now?: () => number;
  maxKeys?: number;
}

export function createRateLimiter({ limit, windowMs, now = Date.now, maxKeys = 10_000 }: Options): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    take(key) {
      const t = now();
      const recent = (hits.get(key) ?? []).filter((at) => t - at < windowMs);

      if (recent.length >= limit) {
        hits.set(key, recent);
        return windowMs - (t - recent[0]);
      }

      recent.push(t);
      hits.delete(key); // re-insert so Map order = least recently used first
      hits.set(key, recent);
      if (hits.size > maxKeys) hits.delete(hits.keys().next().value!);
      return 0;
    },
  };
}
