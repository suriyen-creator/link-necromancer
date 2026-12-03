import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  clearWaybackCache,
  findSnapshot,
  snapshotUrl,
  waybackTimestampToIso,
} from '../lib/wayback';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function mockFetch(handler: (url: string) => Response | Promise<Response>) {
  const fn = vi.fn(async (input: RequestInfo | URL) => handler(String(input)));
  return { fetchFn: fn as unknown as typeof fetch, calls: fn };
}

const availabilityHit = {
  archived_snapshots: {
    closest: {
      status: '200',
      available: true,
      url: 'http://web.archive.org/web/20210815095401/https://david-dm.org/expressjs/express',
      timestamp: '20210815095401',
    },
  },
};

beforeEach(() => clearWaybackCache());

describe('findSnapshot', () => {
  it('uses a 200 capture from the Availability API, with an https archive URL', async () => {
    const { fetchFn, calls } = mockFetch(() => json(availabilityHit));
    const snap = await findSnapshot('https://david-dm.org/expressjs/express', { fetchFn });
    expect(snap).toEqual({
      url: 'https://web.archive.org/web/20210815095401/https://david-dm.org/expressjs/express',
      timestamp: '2021-08-15T09:54:01Z',
    });
    expect(calls).toHaveBeenCalledTimes(1);
    expect(String(calls.mock.calls[0][0])).toBe(
      'https://archive.org/wayback/available?url=https%3A%2F%2Fdavid-dm.org%2Fexpressjs%2Fexpress'
    );
  });

  it('keeps the original http:// URL but always uses https for the archive host', async () => {
    const { fetchFn } = mockFetch(() =>
      json({ archived_snapshots: { closest: { status: '200', timestamp: '19991009015113' } } })
    );
    const snap = await findSnapshot('http://www.geocities.com/SiliconValley/', { fetchFn });
    expect(snap?.url).toBe('https://web.archive.org/web/19991009015113/http://www.geocities.com/SiliconValley/');
  });

  it('ignores a non-200 closest capture and falls back to CDX (last row wins)', async () => {
    const { fetchFn, calls } = mockFetch((url) =>
      url.startsWith('https://archive.org/')
        ? json({ archived_snapshots: { closest: { status: '301', timestamp: '20200101000000' } } })
        : json([
            ['timestamp', 'original'],
            ['20120101000000', 'http://www.google.com/reader/view/'],
            ['20130630000000', 'http://www.google.com/reader/view/'],
          ])
    );
    const snap = await findSnapshot('https://www.google.com/reader/view/', { fetchFn });
    expect(snap?.timestamp).toBe('2013-06-30T00:00:00Z');
    const cdxUrl = String(calls.mock.calls[1][0]);
    expect(cdxUrl).toContain('https://web.archive.org/cdx/search/cdx?url=');
    expect(cdxUrl).toContain('filter=statuscode:200');
    expect(cdxUrl).toContain('limit=-1');
  });

  it('returns null when neither API has a capture, and caches that answer', async () => {
    const { fetchFn, calls } = mockFetch((url) =>
      url.startsWith('https://archive.org/') ? json({ archived_snapshots: {} }) : json([])
    );
    expect(await findSnapshot('https://never.example/', { fetchFn })).toBeNull();
    expect(await findSnapshot('https://never.example/', { fetchFn })).toBeNull();
    expect(calls).toHaveBeenCalledTimes(2); // one Availability + one CDX, then cached
  });

  it('caches hits', async () => {
    const { fetchFn, calls } = mockFetch(() => json(availabilityHit));
    await findSnapshot('https://david-dm.org/expressjs/express', { fetchFn });
    await findSnapshot('https://david-dm.org/expressjs/express', { fetchFn });
    expect(calls).toHaveBeenCalledTimes(1);
  });

  it('falls back to CDX when the Availability API errors', async () => {
    const { fetchFn } = mockFetch((url) =>
      url.startsWith('https://archive.org/') ? json({}, 503) : json([['20180224062554', 'https://gemnasium.com/']])
    );
    const snap = await findSnapshot('https://gemnasium.com/', { fetchFn });
    expect(snap?.url).toBe('https://web.archive.org/web/20180224062554/https://gemnasium.com/');
  });

  it('returns null without caching when the archive is unreachable', async () => {
    let down = true;
    const { fetchFn } = mockFetch(() => {
      if (down) throw new TypeError('fetch failed');
      return json(availabilityHit);
    });
    expect(await findSnapshot('https://david-dm.org/expressjs/express', { fetchFn })).toBeNull();
    down = false;
    expect(await findSnapshot('https://david-dm.org/expressjs/express', { fetchFn })).not.toBeNull();
  });

  it('treats malformed JSON as no answer', async () => {
    const { fetchFn } = mockFetch(() => new Response('<html>oops</html>', { status: 200 }));
    expect(await findSnapshot('https://x.example/', { fetchFn })).toBeNull();
  });
});

describe('helpers', () => {
  it('converts Wayback timestamps to ISO 8601', () => {
    expect(waybackTimestampToIso('20210815095401')).toBe('2021-08-15T09:54:01Z');
    expect(waybackTimestampToIso('20210815')).toBe('2021-08-15T00:00:00Z');
  });

  it('builds archive URLs', () => {
    expect(snapshotUrl('20200101000000', 'https://a.com/x')).toBe(
      'https://web.archive.org/web/20200101000000/https://a.com/x'
    );
  });
});
