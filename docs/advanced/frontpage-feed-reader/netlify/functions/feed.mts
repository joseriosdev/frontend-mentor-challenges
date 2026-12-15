// Netlify Function (v2 format): Netlify calls the default export with a
// standard Request and sends back the Response. `config.path` mounts it at
// /api/frontpage/feed on the site's own domain, so the app needs no CORS.
// Netlify bundles this file and its relative imports with esbuild on deploy;
// there are no npm dependencies to install.

import { handleFeedRequest } from '../../server/feed-proxy.ts';
import { createRateLimiter } from '../../server/rate-limit.ts';

// Module scope: lives as long as this warm function instance
const limiter = createRateLimiter({ limit: 60, windowMs: 60_000 });

export default (request: Request): Promise<Response> =>
  handleFeedRequest(request, { fetchFn: fetch, now: Date.now, limiter });

// Must be a literal: Netlify reads `config` from the source without running it,
// so an imported constant is silently ignored (the function would only answer
// at /.netlify/functions/feed). Keep it equal to FEED_PROXY_PATH in feed-proxy.ts.
export const config = { path: '/api/frontpage/feed' };
