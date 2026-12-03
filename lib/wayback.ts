import type { Snapshot, WaybackDependencies } from './types';

const AVAILABILITY_API = 'https://archive.org/wayback/available';
const CDX_API = 'https://web.archive.org/cdx/search/cdx';
export const WAYBACK_TIMEOUT_MS = 10_000;

/** Confirmed answers only (a snapshot, or a confirmed "none"); failures are not cached. */
const cache = new Map<string, Snapshot | null>();

export function clearWaybackCache(): void {
  cache.clear();
}

/** 20210815095401 -> 2021-08-15T09:54:01Z */
export function waybackTimestampToIso(timestamp: string): string {
  const t = timestamp.padEnd(14, '0');
  return `${t.slice(0, 4)}-${t.slice(4, 6)}-${t.slice(6, 8)}T${t.slice(8, 10)}:${t.slice(10, 12)}:${t.slice(12, 14)}Z`;
}

/** Always https://web.archive.org, with the original URL exactly as written. */
export function snapshotUrl(timestamp: string, originalUrl: string): string {
  return `https://web.archive.org/web/${timestamp}/${originalUrl}`;
}

function toSnapshot(timestamp: string, originalUrl: string): Snapshot {
  return { url: snapshotUrl(timestamp, originalUrl), timestamp: waybackTimestampToIso(timestamp) };
}

async function getJson(url: string, deps: WaybackDependencies): Promise<unknown> {
  const res = await deps.fetchFn(url, {
    signal: AbortSignal.timeout(WAYBACK_TIMEOUT_MS),
    headers: { accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Wayback API answered ${res.status}`);
  return res.json();
}

interface AvailabilityResponse {
  archived_snapshots?: {
    closest?: { status?: string; available?: boolean; timestamp?: string };
  };
}

async function fromAvailability(url: string, deps: WaybackDependencies): Promise<string | null> {
  const data = (await getJson(
    `${AVAILABILITY_API}?url=${encodeURIComponent(url)}`,
    deps
  )) as AvailabilityResponse;
  const closest = data?.archived_snapshots?.closest;
  if (closest?.status === '200' && closest.timestamp && /^\d{8,14}$/.test(closest.timestamp)) {
    return closest.timestamp;
  }
  return null;
}

async function fromCdx(url: string, deps: WaybackDependencies): Promise<string | null> {
  const query =
    `${CDX_API}?url=${encodeURIComponent(url)}` +
    '&output=json&filter=statuscode:200&fl=timestamp,original&limit=-1';
  const rows = (await getJson(query, deps)) as unknown;
  if (!Array.isArray(rows)) return null;
  // The first row may be a header (["timestamp", "original"]).
  const captures = rows.filter(
    (row): row is [string, string] => Array.isArray(row) && /^\d{8,14}$/.test(String(row[0]))
  );
  const last = captures.at(-1);
  return last ? last[0] : null;
}

/**
 * Find a 200-status Wayback Machine capture of `url`: Availability API first,
 * CDX API as fallback. Returns null when there is none, or when the archive
 * could not be reached (that case is not cached, so a later call retries).
 */
export async function findSnapshot(
  url: string,
  deps: WaybackDependencies
): Promise<Snapshot | null> {
  if (cache.has(url)) return cache.get(url) ?? null;

  let timestamp: string | null = null;
  try {
    timestamp = await fromAvailability(url, deps);
  } catch {
    // The Availability API is flaky; the CDX API below is authoritative.
  }

  if (!timestamp) {
    try {
      timestamp = await fromCdx(url, deps);
    } catch {
      return null; // archive unreachable: unknown, so do not cache
    }
  }

  const snapshot = timestamp ? toSnapshot(timestamp, url) : null;
  cache.set(url, snapshot);
  return snapshot;
}
