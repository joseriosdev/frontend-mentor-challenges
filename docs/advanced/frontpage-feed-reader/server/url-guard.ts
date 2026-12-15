// URL checks for the feed proxy. Pure: no network, no DNS.
//
// The proxy fetches any URL it is given, so without these checks it could be
// used to reach machines that are only visible from inside the server's own
// network (SSRF: server-side request forgery). We only allow http(s) URLs on
// standard ports whose host is a public name or a public IP address.
//
// Limitation: a public hostname whose DNS points to a private IP is not caught
// (that would need a DNS lookup before every fetch). On Netlify's sandboxed
// functions that risk is low; it is documented in the project README.

export type TargetUrlResult =
  | { ok: true; url: URL }
  | { ok: false; kind: 'invalid-url' | 'blocked' };

const ALLOWED_PORTS = new Set(['', '80', '443', '8080', '8443']);

export function parseTargetUrl(raw: string | null): TargetUrlResult {
  if (!raw || raw.length > 2048) return { ok: false, kind: 'invalid-url' };

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, kind: 'invalid-url' };
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, kind: 'invalid-url' };
  }
  // user:password@host URLs are never feeds a reader should follow
  if (url.username || url.password) return { ok: false, kind: 'invalid-url' };

  if (!ALLOWED_PORTS.has(url.port) || !isPublicHost(url.hostname)) {
    return { ok: false, kind: 'blocked' };
  }
  return { ok: true, url };
}

export function isPublicHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!host) return false;

  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.lan')
  ) {
    return false;
  }

  const ipv4 = parseIPv4(host);
  if (ipv4) return isPublicIPv4(ipv4);

  if (host.includes(':')) return isPublicIPv6(host);

  // A plain hostname must have a dot (no single-label intranet names)
  return host.includes('.');
}

function parseIPv4(host: string): number[] | null {
  const parts = host.split('.');
  if (parts.length !== 4) return null;
  const nums = parts.map((p) => (/^\d{1,3}$/.test(p) ? Number(p) : NaN));
  return nums.every((n) => n >= 0 && n <= 255) ? nums : null;
}

function isPublicIPv4([a, b]: number[]): boolean {
  if (a === 0 || a === 10 || a === 127) return false; // this network, private, loopback
  if (a === 169 && b === 254) return false; // link-local (cloud metadata lives here)
  if (a === 172 && b >= 16 && b <= 31) return false; // private
  if (a === 192 && b === 168) return false; // private
  if (a === 100 && b >= 64 && b <= 127) return false; // carrier-grade NAT
  if (a >= 224) return false; // multicast and reserved
  return true;
}

function isPublicIPv6(host: string): boolean {
  if (host === '::' || host === '::1') return false; // unspecified, loopback
  // IPv4-mapped (::ffff:10.0.0.1): judge the embedded IPv4 address
  const mapped = host.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) {
    const ipv4 = parseIPv4(mapped[1]);
    return ipv4 ? isPublicIPv4(ipv4) : false;
  }
  if (/^f[cd]/.test(host)) return false; // unique local fc00::/7
  if (/^fe[89ab]/.test(host)) return false; // link-local fe80::/10
  return true;
}
