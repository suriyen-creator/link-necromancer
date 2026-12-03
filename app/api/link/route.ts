import { lookup } from 'node:dns/promises';
import { checkLink } from '@/lib/check';
import { BlockedUrlError } from '@/lib/ssrf';
import { findSnapshot } from '@/lib/wayback';
import type { DnsResolver, LinkVerdict } from '@/lib/types';

/** Uses the same OS resolver (getaddrinfo) that fetch itself uses. */
const resolver: DnsResolver = {
  resolve4: async (host) => (await lookup(host, { all: true, family: 4 })).map((a) => a.address),
  resolve6: async (host) => (await lookup(host, { all: true, family: 6 })).map((a) => a.address),
};

/**
 * GET /api/link?url=<encoded url>
 *
 * Checks one link and, when it is dead or restless, looks for a Wayback
 * Machine snapshot. 200 with a LinkVerdict; 400 for a missing, malformed,
 * non-http(s), over-long or private/local URL.
 */
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url).searchParams.get('url')?.trim();
  if (!url) {
    return Response.json({ error: 'Missing url parameter' }, { status: 400 });
  }

  try {
    const result = await checkLink(url, { fetchFn: fetch, resolver });
    const verdict: LinkVerdict = { url, ...result };

    if (result.status !== 'alive') {
      const snapshot = await findSnapshot(url, { fetchFn: fetch });
      if (snapshot) verdict.snapshot = snapshot;
    }

    return Response.json(verdict, {
      // Link health changes slowly; let the CDN absorb repeated demo runs.
      headers: { 'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
    });
  } catch (err) {
    if (err instanceof BlockedUrlError) {
      return Response.json({ url, error: err.message }, { status: 400 });
    }
    console.error('link check failed', url, err);
    return Response.json({ url, error: 'Unexpected error while checking this link' }, { status: 500 });
  }
}
