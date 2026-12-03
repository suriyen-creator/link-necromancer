import ipaddr from 'ipaddr.js';
import type { DnsResolver } from './types';

/** The URL itself is not allowed (bad scheme, too long, private address). API answers 400. */
export class BlockedUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BlockedUrlError';
  }
}

/** The hostname resolved to no address at all: the link is dead, not blocked. */
export class DnsLookupError extends Error {
  readonly code = 'ENOTFOUND';
  constructor(hostname: string) {
    super(`DNS lookup failed for ${hostname}`);
    this.name = 'DnsLookupError';
  }
}

export const MAX_URL_LENGTH = 2048;

/**
 * True for addresses a public link checker must never contact: loopback,
 * private, link-local, unique-local, CGNAT, multicast, unspecified, reserved,
 * and IPv6 forms that embed IPv4 (6to4, Teredo, NAT64). Only ipaddr.js's
 * `unicast` range (ordinary public addresses) is allowed. IPv4-mapped IPv6
 * (::ffff:a.b.c.d) is unwrapped and judged as IPv4.
 */
export function isBlockedAddress(address: string): boolean {
  if (!ipaddr.isValid(address)) return true;
  let parsed = ipaddr.parse(address);
  if (parsed.kind() === 'ipv6') {
    const v6 = parsed as ipaddr.IPv6;
    if (v6.isIPv4MappedAddress()) parsed = v6.toIPv4Address();
  }
  return parsed.range() !== 'unicast';
}

function isLocalhostName(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/\.$/, '');
  return h === 'localhost' || h.endsWith('.localhost');
}

async function resolveAll(hostname: string, resolver: DnsResolver): Promise<string[]> {
  const [v4, v6] = await Promise.all([
    resolver.resolve4(hostname).catch(() => [] as string[]),
    resolver.resolve6(hostname).catch(() => [] as string[]),
  ]);
  return [...v4, ...v6];
}

/**
 * Validate that a URL may be fetched by the server.
 *
 * @throws BlockedUrlError for non-http(s), over-long, malformed, localhost or
 *   private/reserved targets (by IP literal or by any resolved address)
 * @throws DnsLookupError when the hostname resolves to nothing
 * @returns the resolved public addresses
 */
export async function assertPublicUrl(url: string, resolver: DnsResolver): Promise<string[]> {
  if (url.length > MAX_URL_LENGTH) {
    throw new BlockedUrlError(`URL is longer than ${MAX_URL_LENGTH} characters`);
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new BlockedUrlError('Not a valid URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new BlockedUrlError('Only http and https URLs can be checked');
  }

  // WHATWG URL already normalizes IPv4 shorthands (http://2130706433/ -> 127.0.0.1)
  // and wraps IPv6 literals in brackets.
  const hostname = parsed.hostname.replace(/^\[|\]$/g, '');

  if (isLocalhostName(hostname)) {
    throw new BlockedUrlError('Requests to localhost are not allowed');
  }

  if (ipaddr.isValid(hostname)) {
    if (isBlockedAddress(hostname)) {
      throw new BlockedUrlError('Requests to private or reserved addresses are not allowed');
    }
    return [hostname];
  }

  const addresses = await resolveAll(hostname, resolver);
  if (addresses.length === 0) {
    throw new DnsLookupError(hostname);
  }
  if (addresses.some(isBlockedAddress)) {
    throw new BlockedUrlError('Host resolves to a private or reserved address');
  }
  return addresses;
}
