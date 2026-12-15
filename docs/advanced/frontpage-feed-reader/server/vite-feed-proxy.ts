// Vite plugin: serves /api/frontpage/feed in `npm run dev` and `npm run preview`
// with the same handler the Netlify Function uses, so the app works locally
// without the Netlify CLI. It only adapts Node's request/response objects to
// the web-standard Request/Response the handler expects.

import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { FEED_PROXY_PATH, handleFeedRequest } from './feed-proxy.ts';
import { createRateLimiter } from './rate-limit.ts';

export function feedProxy(): Plugin {
  // Generous locally: one developer reloading the dashboard is not abuse
  const limiter = createRateLimiter({ limit: 600, windowMs: 60_000 });

  async function middleware(req: IncomingMessage, res: ServerResponse, next: () => void) {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname !== FEED_PROXY_PATH) return next();

    const request = new Request(url, {
      method: req.method,
      headers: { 'x-forwarded-for': req.socket.remoteAddress ?? 'local' },
    });
    const response = await handleFeedRequest(request, { fetchFn: fetch, now: Date.now, limiter });

    res.statusCode = response.status;
    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.end(Buffer.from(await response.arrayBuffer()));
  }

  return {
    name: 'frontpage-feed-proxy',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
