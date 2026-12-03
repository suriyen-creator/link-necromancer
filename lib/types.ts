/**
 * Link status classification: alive (accessible), dead (inaccessible), or restless (uncertain)
 */
export type LinkStatus = 'alive' | 'dead' | 'restless';

/**
 * A link extracted from markdown with its exact source position
 */
export interface ExtractedLink {
  url: string;   // The URL as it appears in markdown
  start: number; // Byte offset where URL begins (inclusive)
  end: number;   // Byte offset where URL ends (exclusive)
}

/**
 * A Wayback Machine archived snapshot
 */
export interface Snapshot {
  url: string;       // Full Wayback snapshot URL
  timestamp: string; // ISO 8601 timestamp of snapshot
}

/**
 * The complete result of checking a single link (API response)
 */
export interface LinkVerdict {
  url: string;           // Original URL that was checked
  status: LinkStatus;    // alive | dead | restless
  httpCode?: number;     // HTTP status code if check completed
  finalUrl?: string;     // Final URL after following redirects (if different)
  snapshot?: Snapshot;   // Wayback snapshot if found (only for dead/restless)
  error?: string;        // Error message if check failed
}

/**
 * Internal result from link checking (before Wayback lookup)
 */
export interface CheckResult {
  status: LinkStatus;
  httpCode?: number;
  finalUrl?: string;
  error?: string;
}

/**
 * Result of extracting links from markdown
 */
export interface ExtractionResult {
  links: ExtractedLink[];
  skippedCount: number;
}

/**
 * Map from original URLs to replacement URLs (typically Wayback snapshots)
 */
export type ReplacementMap = Map<string, string>;

/**
 * DNS resolver interface for SSRF protection
 */
export interface DnsResolver {
  resolve4(hostname: string): Promise<string[]>;
  resolve6(hostname: string): Promise<string[]>;
}

/**
 * Dependencies for link checking (injected for testability)
 */
export interface CheckDependencies {
  fetchFn: typeof fetch;
  resolver: DnsResolver;
}

/**
 * Dependencies for Wayback Machine lookup (injected for testability)
 */
export interface WaybackDependencies {
  fetchFn: typeof fetch;
}

/**
 * A Wayback Machine snapshot (internal type for wayback.ts)
 */
export interface WaybackSnapshot {
  url: string;       // Wayback snapshot URL
  timestamp: string; // ISO 8601 timestamp
}
