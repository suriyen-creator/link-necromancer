import { classifyResponse } from './classify';
import { assertPublicUrl, BlockedUrlError, DnsLookupError } from './ssrf';
import type { CheckDependencies, CheckResult } from './types';

export const CHECK_TIMEOUT_MS = 8000;
export const MAX_REDIRECTS = 5;
export const USER_AGENT =
  'LinkNecromancer/1.0 (+https://github.com/suriyen-creator/link-necromancer)';

export interface CheckOptions {
  /** Overall budget for the whole check (all hops and the GET retry). */
  timeoutMs?: number;
}

interface Hop {
  httpCode: number;
  finalUrl: string;
}

/** A redirect target failed the SSRF guard: the link is treated as dead. */
class BlockedRedirectError extends Error {
  readonly code = 'EBLOCKED_REDIRECT';
}

/** Map a thrown fetch/DNS error to an error code understood by classifyResponse. */
export function errorCode(err: unknown): string {
  if (err instanceof DnsLookupError) return err.code;
  if (err instanceof BlockedRedirectError) return err.code;
  const e = err as { name?: string; code?: string; cause?: { code?: string; name?: string } };
  if (e?.name === 'AbortError' || e?.name === 'TimeoutError') return 'ETIMEDOUT';
  if (e?.cause?.name === 'AbortError' || e?.cause?.name === 'TimeoutError') return 'ETIMEDOUT';
  const code = e?.cause?.code ?? e?.code;
  if (code === 'UND_ERR_CONNECT_TIMEOUT' || code === 'UND_ERR_HEADERS_TIMEOUT') return 'ETIMEDOUT';
  return code ?? 'EFETCH';
}

const ERROR_MESSAGES: Record<string, string> = {
  ENOTFOUND: 'Domain does not resolve',
  EAI_AGAIN: 'DNS lookup failed',
  ECONNREFUSED: 'Connection refused',
  ECONNRESET: 'Connection reset',
  ETIMEDOUT: 'Timed out',
  EBLOCKED_REDIRECT: 'Redirects to a private address',
};

function describeError(code: string): string {
  if (ERROR_MESSAGES[code]) return ERROR_MESSAGES[code];
  if (code.startsWith('CERT_') || code.includes('TLS') || code.includes('CERT')) {
    return 'TLS certificate error';
  }
  return `Request failed (${code})`;
}

function siteOf(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, '');
}

/**
 * A deep link that now lands on the front page of a different site
 * (http://www.geocities.com/SiliconValley/ -> https://www.yahoo.com/) is a
 * classic "soft death": the server says 200, but the content is gone.
 */
export function isRedirectToForeignHomepage(originalUrl: string, finalUrl: string): boolean {
  const from = new URL(originalUrl);
  const to = new URL(finalUrl);
  const deepLink = from.pathname !== '/' || from.search !== '';
  const homepage = to.pathname === '/' && to.search === '';
  return deepLink && homepage && siteOf(from.hostname) !== siteOf(to.hostname);
}

async function request(
  url: string,
  method: 'HEAD' | 'GET',
  deps: CheckDependencies,
  signal: AbortSignal
): Promise<Hop> {
  let current = url;
  for (let hop = 0; ; hop++) {
    if (hop > 0) {
      try {
        await assertPublicUrl(current, deps.resolver);
      } catch (err) {
        if (err instanceof BlockedUrlError) throw new BlockedRedirectError(err.message);
        throw err;
      }
    }

    const res = await deps.fetchFn(current, {
      method,
      redirect: 'manual',
      signal,
      headers: { 'user-agent': USER_AGENT, accept: '*/*' },
    });
    // We only need the status line and headers.
    res.body?.cancel().catch(() => {});

    const location = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && location && hop < MAX_REDIRECTS) {
      current = new URL(location, current).href;
      continue;
    }
    return { httpCode: res.status, finalUrl: current };
  }
}

/**
 * Check whether a URL is still alive.
 *
 * The SSRF guard runs before the first request and on every redirect hop.
 * HEAD is tried first; GET is tried once if HEAD fails or answers with an
 * error status (many servers mishandle HEAD). One time budget covers the
 * whole check.
 *
 * @throws BlockedUrlError when the URL itself may not be checked (API: 400)
 */
export async function checkLink(
  url: string,
  deps: CheckDependencies,
  options: CheckOptions = {}
): Promise<CheckResult> {
  try {
    await assertPublicUrl(url, deps.resolver);
  } catch (err) {
    if (err instanceof BlockedUrlError) throw err;
    const code = errorCode(err);
    return { status: classifyResponse(undefined, code), error: describeError(code) };
  }

  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new DOMException('Link check timed out', 'TimeoutError')),
    options.timeoutMs ?? CHECK_TIMEOUT_MS
  );

  try {
    let hop: Hop | undefined;
    let headError: unknown;
    try {
      hop = await request(url, 'HEAD', deps, controller.signal);
    } catch (err) {
      headError = err;
    }

    const headTimedOut = headError !== undefined && errorCode(headError) === 'ETIMEDOUT';
    const blocked = headError instanceof BlockedRedirectError;
    const shouldRetry = !headTimedOut && !blocked && (hop === undefined || hop.httpCode >= 400);

    if (shouldRetry) {
      try {
        hop = await request(url, 'GET', deps, controller.signal);
        headError = undefined;
      } catch (err) {
        // Keep the HEAD answer if there was one; otherwise report the GET error.
        if (hop === undefined) headError = err;
      }
    }

    if (hop === undefined) {
      const code = errorCode(headError);
      return { status: classifyResponse(undefined, code), error: describeError(code) };
    }

    const result: CheckResult = {
      status: classifyResponse(hop.httpCode),
      httpCode: hop.httpCode,
    };
    if (hop.finalUrl !== url) result.finalUrl = hop.finalUrl;
    if (result.status === 'alive' && isRedirectToForeignHomepage(url, hop.finalUrl)) {
      result.status = 'restless';
      result.error = 'Redirects to the homepage of another site';
    }
    return result;
  } finally {
    clearTimeout(timer);
  }
}
