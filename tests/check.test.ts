import { describe, it, expect, vi } from 'vitest';
import { checkLink, errorCode, USER_AGENT } from '../lib/check';
import { BlockedUrlError } from '../lib/ssrf';
import type { CheckDependencies, DnsResolver } from '../lib/types';

const publicDns: DnsResolver = {
  resolve4: async (host) => (host.includes('private') ? ['10.0.0.5'] : ['93.184.216.34']),
  resolve6: async () => [],
};

const noDns: DnsResolver = {
  resolve4: async () => [],
  resolve6: async () => [],
};

function response(status: number, headers: Record<string, string> = {}): Response {
  return new Response(status === 204 || status === 304 || status < 200 ? null : 'body', {
    status,
    headers,
  });
}

type Route = (url: string, init: RequestInit) => Response | Promise<Response>;

function deps(route: Route, resolver: DnsResolver = publicDns) {
  const fetchFn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
    route(String(input), init ?? {})
  );
  return { deps: { fetchFn: fetchFn as unknown as typeof fetch, resolver } as CheckDependencies, fetchFn };
}

function fetchError(code: string): Error {
  return Object.assign(new TypeError('fetch failed'), { cause: { code } });
}

describe('checkLink', () => {
  it('HEAD 200 is alive, with manual redirects and our User-Agent', async () => {
    const { deps: d, fetchFn } = deps(() => response(200));
    await expect(checkLink('https://ok.example/', d)).resolves.toEqual({ status: 'alive', httpCode: 200 });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const init = fetchFn.mock.calls[0][1]!;
    expect(init.method).toBe('HEAD');
    expect(init.redirect).toBe('manual');
    expect((init.headers as Record<string, string>)['user-agent']).toBe(USER_AGENT);
  });

  it('falls back to GET when HEAD answers 405', async () => {
    const { deps: d, fetchFn } = deps((_u, init) => response(init.method === 'HEAD' ? 405 : 200));
    await expect(checkLink('https://nohead.example/', d)).resolves.toMatchObject({ status: 'alive', httpCode: 200 });
    expect(fetchFn.mock.calls.map((c) => c[1]!.method)).toEqual(['HEAD', 'GET']);
  });

  it('falls back to GET when HEAD throws', async () => {
    const { deps: d } = deps((_u, init) => {
      if (init.method === 'HEAD') throw fetchError('ECONNRESET');
      return response(200);
    });
    await expect(checkLink('https://flaky.example/', d)).resolves.toMatchObject({ status: 'alive' });
  });

  it('404 on both HEAD and GET is dead', async () => {
    const { deps: d } = deps(() => response(404));
    await expect(checkLink('https://gone.example/page', d)).resolves.toEqual({ status: 'dead', httpCode: 404 });
  });

  it('403 is restless', async () => {
    const { deps: d } = deps(() => response(403));
    await expect(checkLink('https://shy.example/', d)).resolves.toMatchObject({ status: 'restless', httpCode: 403 });
  });

  it('follows redirects and reports the final URL', async () => {
    const { deps: d } = deps((url) => {
      if (url === 'https://a.example/') return response(301, { location: '/b' });
      if (url === 'https://a.example/b') return response(302, { location: 'https://c.example/end' });
      return response(200);
    });
    await expect(checkLink('https://a.example/', d)).resolves.toEqual({
      status: 'alive',
      httpCode: 200,
      finalUrl: 'https://c.example/end',
    });
  });

  it('a redirect to a private address is dead, not followed', async () => {
    const { deps: d, fetchFn } = deps((url) =>
      url.includes('private') ? response(200) : response(302, { location: 'http://private.example/admin' })
    );
    const result = await checkLink('https://redirector.example/', d);
    expect(result.status).toBe('dead');
    expect(result.error).toMatch(/private/i);
    expect(fetchFn.mock.calls.some((c) => String(c[0]).includes('private'))).toBe(false);
  });

  it('a redirect to an IP-literal metadata address is not followed', async () => {
    const { deps: d, fetchFn } = deps(() => response(302, { location: 'http://169.254.169.254/latest' }));
    const result = await checkLink('https://redirector.example/', d);
    expect(result.status).toBe('dead');
    expect(fetchFn.mock.calls.every((c) => !String(c[0]).includes('169.254'))).toBe(true);
  });

  it('stops after 5 redirect hops and classifies the last response', async () => {
    let n = 0;
    const { deps: d, fetchFn } = deps(() => response(302, { location: `/hop${++n}` }));
    const result = await checkLink('https://loop.example/', d);
    expect(result.httpCode).toBe(302);
    // 1 initial request + 5 redirects, for HEAD only (3xx is not an error status)
    expect(fetchFn).toHaveBeenCalledTimes(6);
  });

  it('throws BlockedUrlError for a private target before any request', async () => {
    const { deps: d, fetchFn } = deps(() => response(200));
    await expect(checkLink('http://127.0.0.1:8080/', d)).rejects.toBeInstanceOf(BlockedUrlError);
    await expect(checkLink('http://private.example/', d)).rejects.toBeInstanceOf(BlockedUrlError);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('a domain that does not resolve is dead (ENOTFOUND)', async () => {
    const { deps: d, fetchFn } = deps(() => response(200), noDns);
    await expect(checkLink('https://gone.example/', d)).resolves.toEqual({
      status: 'dead',
      error: 'Domain does not resolve',
    });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('connection refused is dead', async () => {
    const { deps: d } = deps(() => {
      throw fetchError('ECONNREFUSED');
    });
    await expect(checkLink('https://down.example/', d)).resolves.toEqual({
      status: 'dead',
      error: 'Connection refused',
    });
  });

  it('times out within the overall budget and is dead', async () => {
    const { deps: d, fetchFn } = deps(
      (_u, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(init.signal!.reason));
        })
    );
    const started = Date.now();
    const result = await checkLink('https://slow.example/', d, { timeoutMs: 50 });
    expect(result).toEqual({ status: 'dead', error: 'Timed out' });
    expect(Date.now() - started).toBeLessThan(1000);
    // A timed-out HEAD is not retried with GET: the budget is already spent.
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});

describe('soft death: redirect to another site\'s homepage', () => {
  it('a deep link that lands on a foreign homepage is restless', async () => {
    const { deps: d } = deps((url) =>
      url.startsWith('http://www.geocities.com') ? response(301, { location: 'https://www.yahoo.com/' }) : response(200)
    );
    await expect(checkLink('http://www.geocities.com/SiliconValley/', d)).resolves.toEqual({
      status: 'restless',
      httpCode: 200,
      finalUrl: 'https://www.yahoo.com/',
      error: 'Redirects to the homepage of another site',
    });
  });

  it.each([
    ['https://developer.mozilla.org/', 'https://developer.mozilla.org/en-US/'], // same site
    ['http://example.com/docs', 'https://www.example.com/'], // same site, www and https
    ['https://a.example/', 'https://b.example/'], // was already a homepage
    ['https://travis-ci.org/rails/rails', 'https://app.travis-ci.com/rails/rails'], // moved, still deep
  ])('%s -> %s stays alive', async (from, to) => {
    const { deps: d } = deps((url) => (url === from ? response(301, { location: to }) : response(200)));
    await expect(checkLink(from, d)).resolves.toMatchObject({ status: 'alive' });
  });
});

describe('errorCode', () => {
  it.each([
    [fetchError('ENOTFOUND'), 'ENOTFOUND'],
    [fetchError('CERT_HAS_EXPIRED'), 'CERT_HAS_EXPIRED'],
    [fetchError('UND_ERR_CONNECT_TIMEOUT'), 'ETIMEDOUT'],
    [new DOMException('x', 'TimeoutError'), 'ETIMEDOUT'],
    [new DOMException('x', 'AbortError'), 'ETIMEDOUT'],
    [new Error('weird'), 'EFETCH'],
  ])('maps %o to %s', (err, code) => {
    expect(errorCode(err)).toBe(code);
  });
});
