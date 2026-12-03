# Design Document

## Overview

Link Necromancer is a client-server web application that repairs broken links in markdown documents by replacing them with Wayback Machine snapshots. The system follows a layered architecture with clear separation between pure computation (link extraction and rewriting), I/O effects (HTTP checking and Wayback lookups), and presentation (progressive UI rendering).

The core design principle is **testability through dependency injection**: every module that performs I/O accepts injected functions (fetch, DNS resolver) so that unit and property-based tests never make real network calls. The markdown processing pipeline is built on **offset-based rewriting** to ensure correctness: extracted links carry their exact source positions, and replacements are applied by string slicing rather than regex or string replacement, preventing double-wrapping when Wayback URLs (which contain the original URL) are processed.

The UI progressively renders results as link checks complete, using a client-side concurrency pool to limit parallel API calls to 5. The backend provides a single-link check endpoint that combines HTTP verification and Wayback lookup, returning a structured verdict that the client uses to render tombstone states.

### Key Design Decisions

1. **Offset-based rewriting**: Links are extracted with `{url, start, end}` where `markdown.slice(start, end) === url`. Replacements are applied from the end of the string to avoid offset invalidation. This ensures correctness properties (identity, exact offsets, no double-wrap) hold.

2. **Manual redirect handling**: HTTP redirects are followed manually with SSRF guards applied to every hop, rather than relying on `fetch` automatic redirect following, which would bypass security checks.

3. **HEAD-first fallback**: Link checking tries HEAD first to minimize bandwidth, with a single GET retry if HEAD fails (405/501 or unexpected error). The GET response body is aborted after headers arrive.

4. **Two-stage Wayback lookup**: The availability API (`/wayback/available`) is tried first for speed; if it fails to return a 200-status snapshot, the CDX API provides a fallback with full history.

5. **Injected dependencies**: All network operations accept injected `fetch` and DNS resolver functions, enabling pure unit tests with mocked responses.

6. **Shared response type**: The API response type lives in `lib/types.ts` and is imported by both server and client, ensuring the contract cannot drift.

## Architecture

The system consists of three layers:

### Pure Computation Layer (`lib/extract.ts`, `lib/rewrite.ts`, `lib/classify.ts`)

Pure functions with no I/O. These modules accept markdown strings, HTTP codes, and error types, and return structured data or transformed strings. Fully testable with unit and property-based tests.

**Responsibilities:**
- Parse markdown AST and extract URLs with source offsets
- Classify HTTP responses and errors into `alive | dead | restless`
- Rewrite markdown by offset, applying a replacement map

**Boundaries:**
- Input: markdown text, HTTP codes, error types, replacement maps
- Output: extracted links, link status, rewritten markdown
- No dependencies on Next.js, React, or Node.js APIs

### I/O Effect Layer (`lib/ssrf.ts`, `lib/check.ts`, `lib/wayback.ts`, `lib/pool.ts`)

Functions that perform network I/O but accept injected dependencies for testability.

**Responsibilities:**
- Validate URLs against SSRF attack patterns (private/local networks)
- Check link availability via HTTP HEAD/GET with manual redirect following
- Query Wayback Machine APIs for archived snapshots
- Batch concurrent operations with a concurrency limit (client-side)

**Boundaries:**
- Input: URLs, injected `fetch` and DNS resolver
- Output: link verdicts, snapshots, errors
- Dependencies: injected functions only (never direct `fetch` or `dns.promises.resolve`)

### Presentation Layer (`app/`, `components/`)

Next.js App Router pages and React components. Server components for the page shell; client components for interactive UI (input, graveyard, result panel).

**Responsibilities:**
- Render markdown input with "Summon a cursed README" and "Raise the Dead" buttons
- Call `/api/link` for each unique URL with concurrency limit of 5
- Render tombstone states progressively as results arrive
- Provide diff view, per-link toggles, and download functionality

**Boundaries:**
- Input: user markdown, API responses
- Output: rendered HTML, downloadable markdown
- Dependencies: Next.js, React, Tailwind CSS

### API Layer (`app/api/link/route.ts`)

A single GET endpoint that checks one URL and returns a verdict with optional Wayback snapshot.

**Responsibilities:**
- Decode and validate URL from query parameter
- Run SSRF guard, classify link status, perform Wayback lookup for dead/restless links
- Return structured JSON with `{url, status, httpCode?, finalUrl?, snapshot?, error?}`

**Boundaries:**
- Input: URL query parameter
- Output: JSON LinkVerdict
- Error responses: HTTP 400 for invalid/blocked URLs

## Components and Interfaces

### `lib/types.ts`

Shared TypeScript type definitions.

```typescript
export type LinkStatus = 'alive' | 'dead' | 'restless';

export interface ExtractedLink {
  url: string;
  start: number;  // byte offset in markdown where URL begins
  end: number;    // byte offset in markdown where URL ends (exclusive)
}

export interface Snapshot {
  url: string;      // Wayback Machine snapshot URL
  timestamp: string; // ISO 8601 timestamp of the archived snapshot
}

export interface LinkVerdict {
  url: string;
  status: LinkStatus;
  httpCode?: number;        // present if HTTP check completed
  finalUrl?: string;        // present if redirects occurred
  snapshot?: Snapshot;      // present if Wayback lookup succeeded
  error?: string;           // present if check failed
}

export interface CheckResult {
  status: LinkStatus;
  httpCode?: number;
  finalUrl?: string;
  error?: string;
}
```

### `lib/extract.ts`

Parses markdown and extracts HTTP(S) URLs with source offsets.

```typescript
export interface ExtractionResult {
  links: ExtractedLink[];
  skippedCount: number;
}

/**
 * Extract all http(s) URLs from markdown, excluding code blocks and inline code.
 * Returns each URL occurrence with its exact source offset.
 */
export function extractLinks(markdown: string): ExtractionResult;

/**
 * Remove duplicate URLs while preserving first-seen order.
 * Returns one ExtractedLink per unique URL (the first occurrence).
 */
export function uniqueUrls(links: ExtractedLink[]): ExtractedLink[];
```

**Implementation notes:**
- Use `unified` with `remark-parse` and `remark-gfm` to parse markdown
- Walk the AST with `unist-util-visit`
- Extract URLs from: `link`, `image`, `definition` (reference-style), `autolink`, and GFM `url` nodes
- Skip nodes where any ancestor is `code`, `inlineCode`, or `blockCode`
- For each URL, record `{url, start: node.position.start.offset, end: node.position.end.offset}`
- Adjust offsets to point at the URL itself, not the entire link node (e.g., for `[text](url)`, extract the offset of `url` only)
- Filter out `mailto:`, relative URLs (not starting with `http://` or `https://`), and fragment-only URLs (`#...`)
- Count skipped URLs and return in `skippedCount`

### `lib/rewrite.ts`

Rewrites markdown by replacing URLs at specified offsets.

```typescript
export type ReplacementMap = Map<string, string>;

/**
 * Replace URLs in markdown using a map of original -> replacement URLs.
 * Only URLs present in the map are replaced.
 * Text outside replaced ranges is preserved byte-for-byte.
 * Replacements are applied from end to start to maintain offset validity.
 */
export function rewriteMarkdown(
  markdown: string,
  links: ExtractedLink[],
  replacements: ReplacementMap
): string;
```

**Implementation notes:**
- Filter `links` to only those whose `url` is in `replacements`
- Sort filtered links by `start` offset in descending order
- For each link, replace `markdown.slice(start, end)` with `replacements.get(url)`
- Use string slicing: `markdown.slice(0, start) + replacement + markdown.slice(end)`
- Return modified markdown

### `lib/classify.ts`

Classifies HTTP responses and errors into link status.

```typescript
/**
 * Classify an HTTP status code or error type into a LinkStatus.
 * Every code 100-599 and every known error maps to exactly one status.
 */
export function classifyResponse(
  httpCode?: number,
  error?: string
): LinkStatus;
```

**Implementation notes:**
- `2xx` or `3xx` → `alive`
- `404`, `410`, `5xx` → `dead`
- `401`, `403`, `429` → `restless`
- DNS error (`ENOTFOUND`, `EAI_AGAIN`) → `dead`
- Connection refused (`ECONNREFUSED`) → `dead`
- TLS error (`CERT_HAS_EXPIRED`, `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, etc.) → `dead`
- Timeout (`ETIMEDOUT`, `ECONNRESET`) → `dead`
- Other codes (1xx, 4xx except 401/403/429) → `restless`

### `lib/ssrf.ts`

SSRF protection: validates that URLs do not resolve to private or local networks.

```typescript
export interface DnsResolver {
  resolve4(hostname: string): Promise<string[]>;
  resolve6(hostname: string): Promise<string[]>;
}

/**
 * Validate that a URL does not resolve to a private or local network.
 * Throws an error if the URL is blocked.
 */
export async function assertPublicUrl(
  url: string,
  resolver: DnsResolver
): Promise<void>;
```

**Implementation notes:**
- Parse URL to extract hostname
- Reject `localhost` by name
- Resolve hostname to IPv4 and IPv6 addresses (try both, ignore failures)
- For each IP, check against blocked ranges:
  - Loopback: `127.0.0.0/8`, `::1`
  - Private: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`
  - Link-local: `169.254.0.0/16`, `fe80::/10`
  - Unique local: `fc00::/7`
  - CGNAT: `100.64.0.0/10`
  - Zero conf: `0.0.0.0/8`
  - Multicast: `224.0.0.0/4`, `ff00::/8`
- If any IP is in a blocked range, throw an error
- Use a library like `ipaddr.js` for IP range checks

### `lib/check.ts`

Checks link availability via HTTP with SSRF guard and manual redirects.

```typescript
export interface CheckDependencies {
  fetchFn: typeof fetch;
  resolver: DnsResolver;
}

/**
 * Check if a URL is accessible.
 * Applies SSRF guard, follows redirects manually (max 5 hops),
 * tries HEAD first with GET fallback.
 * Returns status, final URL, HTTP code, or error.
 */
export async function checkLink(
  url: string,
  deps: CheckDependencies
): Promise<CheckResult>;
```

**Implementation notes:**
- Reject URLs longer than 2048 characters
- Call `assertPublicUrl(url, deps.resolver)` to guard against SSRF
- Create an `AbortController` with 8-second timeout
- Try HEAD request first with User-Agent header (e.g., `LinkNecromancer/1.0 (+https://github.com/...)`)
- Set `redirect: 'manual'` to handle redirects ourselves
- If response status is 3xx, extract `Location` header, resolve relative URLs, guard the new URL, and retry (up to 5 hops total)
- If HEAD returns 405 or 501, retry once with GET (same redirect logic)
- If GET is used, abort the response body after headers arrive (call `response.body?.cancel()` or close the stream)
- If any request succeeds (2xx after redirects), return `{status: 'alive', httpCode, finalUrl}`
- If timeout or connection error occurs, classify with `classifyResponse(undefined, error.code)`
- Return `{status, httpCode?, finalUrl?, error?}`

### `lib/wayback.ts`

Queries Wayback Machine for archived snapshots.

```typescript
export interface WaybackSnapshot {
  url: string;      // Wayback snapshot URL
  timestamp: string; // ISO 8601 timestamp
}

export interface WaybackDependencies {
  fetchFn: typeof fetch;
}

/**
 * Find a 200-status Wayback Machine snapshot for a URL.
 * Tries availability API first, then CDX API.
 * Returns null if no snapshot found.
 * Results are cached in a module-level Map.
 */
export async function findSnapshot(
  url: string,
  deps: WaybackDependencies
): Promise<WaybackSnapshot | null>;
```

**Implementation notes:**
- Maintain a module-level `Map<string, WaybackSnapshot | null>` for caching
- If `url` is in cache, return cached result
- Query `https://archive.org/wayback/available?url=${encodeURIComponent(url)}`
- If response has `archived_snapshots.closest.status === "200"`, extract `url` and `timestamp`, cache and return
- Otherwise, query CDX API: `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(url)}&output=json&filter=statuscode:200&fl=timestamp,original&limit=-1`
- CDX returns JSON array of arrays: `[["timestamp", "original"], ...]`
- Take the last row (most recent 200-status snapshot)
- Construct snapshot URL: `https://web.archive.org/web/${timestamp}/${original}`
- Normalize `http://` in original URL to `https://`
- Cache and return `{url, timestamp}` (convert timestamp to ISO 8601 if needed)
- If no snapshot found, cache `null` and return `null`

### `lib/pool.ts`

Client-side concurrency limiter for parallel async operations.

```typescript
/**
 * Run async operations on items with a concurrency limit.
 * Returns results in the order items complete (not input order).
 */
export async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]>;
```

**Implementation notes:**
- Use a queue and a pool of active promises
- Start `limit` workers initially
- As each worker completes, start the next one
- Collect results as they arrive (order not preserved)
- Return all results when queue is empty

### `lib/sample.ts`

Demo markdown content with known dead and alive links.

```typescript
/**
 * Example markdown document styled as an abandoned project README.
 * Contains known alive links, dead links with/without Wayback snapshots,
 * and one URL in a code block to demonstrate exclusion.
 */
export const SAMPLE_MARKDOWN: string;
```

**Content requirements:**
- Include section headers, badges, and inline code (not containing URLs)
- Include these URLs as inline links or badges:
  - `https://github.com/` (alive)
  - `https://developer.mozilla.org/` (alive)
  - `https://david-dm.org/expressjs/express` (dead, 2021 snapshot)
  - `https://gemnasium.com/` (dead, 2018 snapshot)
  - `https://bitbucket.org/pypy/pypy` (dead, 2020 snapshot)
  - `https://www.ohloh.net/` (dead, 2014 snapshot)
  - `http://www.geocities.com/SiliconValley/` (restless, 1999 snapshot)
  - `https://www.google.com/reader/` (dead, no snapshot)
- Include one URL inside a fenced code block (e.g., installation instructions)
- Keep total length under 1000 characters

### `app/api/link/route.ts`

API endpoint for checking a single link.

```typescript
import type { LinkVerdict } from '@/lib/types';

export async function GET(request: Request): Promise<Response>;
```

**Implementation notes:**
- Extract `url` from query parameters: `new URL(request.url).searchParams.get('url')`
- If `url` is missing or empty, return `Response.json({error: 'Missing url parameter'}, {status: 400})`
- Try to check the link with `checkLink(url, {fetchFn: fetch, resolver: dns.promises})`
- If SSRF guard rejects the URL, return `Response.json({url, error: 'URL blocked'}, {status: 400})`
- If status is `dead` or `restless`, call `findSnapshot(url, {fetchFn: fetch})`
- Build `LinkVerdict` with `{url, status, httpCode?, finalUrl?, snapshot?, error?}`
- Return `Response.json(verdict)`

### `components/MarkdownInput.tsx`

Client component with textarea and action buttons.

**Props:**
```typescript
interface MarkdownInputProps {
  value: string;
  onChange: (value: string) => void;
  onLoadSample: () => void;
  onCheck: () => void;
  disabled?: boolean;
}
```

**Render:**
- Textarea with `value` and `onChange`
- Button: "Summon a cursed README" → calls `onLoadSample`
- Button: "Raise the Dead" → calls `onCheck`
- Disable buttons when `disabled` is true

### `components/Graveyard.tsx`

Client component that displays tombstone grid and summary counts.

**Props:**
```typescript
interface GraveyardProps {
  verdicts: LinkVerdict[];
}
```

**Render:**
- Summary bar with counts: `X breathing · Y risen · Z lost · W restless`
- Grid layout (responsive: 1 column mobile, 2-4 desktop)
- Render one `Tombstone` per verdict

### `components/Tombstone.tsx`

Client component for a single link result card.

**Props:**
```typescript
interface TombstoneProps {
  verdict: LinkVerdict;
}
```

**Render:**
- Card background: `--crypt` with `--stone` border
- Status label (spooky name + subtitle):
  - `alive` → "Still Breathing" / "Link works" / icon: pulse / color: `--pulse`
  - `risen` → "Risen" / "Dead, restored from Wayback Machine" / icon: `<ZombieHand />` / color: `--ecto`
  - `lost` → "Lost Soul" / "Dead, no archived copy found" / icon: tombstone / color: `--blood`
  - `restless` → "Restless Spirit" / "Could not confirm it is alive" / icon: candle / color: `--candle` (shows the archive link when a snapshot exists, but is never labelled Risen)
- URL display (truncate middle for long URLs, show full URL in tooltip)
- If `verdict.error`, display error message in muted text

**Animation:**
- Fade up from bottom when card first renders (CSS: `@keyframes rise`)
- If status is `risen`, trigger zombie hand animation
- Respect `prefers-reduced-motion: reduce` (no animation)

### `components/ZombieHand.tsx`

Client component with inline SVG for zombie hand animation.

**Props:** none

**Render:**
- Inline SVG with hand shape (fingers, palm)
- Animation: translate from below the card upward, slight rotation, overshoot and settle (~600ms, ease-out)
- Respect `prefers-reduced-motion: reduce` (render without animation)

### `components/ResultPanel.tsx`

Client component for diff view, toggles, and download.

**Props:**
```typescript
interface ResultPanelProps {
  originalMarkdown: string;
  verdicts: LinkVerdict[];
}
```

**State:**
- Track per-link include toggles (default: `dead` on, `restless` off, others disabled)

**Render:**
- Section: "Link Replacement Options"
  - For each verdict, render a toggle:
    - `alive` → disabled, always excluded
    - `dead` → enabled, default on
    - `restless` → enabled, default off
    - `lost` → disabled, always excluded
- Section: "Repaired Markdown"
  - Compute `repairedMarkdown` by calling `rewriteMarkdown` with selected toggles
  - Display diff view (side-by-side or unified, with additions/deletions highlighted)
- Button: "Copy" → copy `repairedMarkdown` to clipboard
- Button: "Download" → trigger download with filename `<original>.resurrected.md` or `README.resurrected.md`

### `app/page.tsx`

Server component (page shell) with client-side state management.

**Structure:**
- Import `SAMPLE_MARKDOWN` from `lib/sample.ts`
- Use client-side state for markdown input, verdicts list, loading flag
- Render:
  - `<MarkdownInput />` with handlers
  - When "Raise the Dead" is clicked:
    - Extract links with `extractLinks`, deduplicate with `uniqueUrls`
    - If more than 150 unique links, show warning message and stop
    - Call `/api/link?url=...` for each unique URL with `runWithConcurrency(links, 5, checkLink)`
    - As each verdict arrives, append to `verdicts` state
  - `<Graveyard verdicts={verdicts} />`
  - `<ResultPanel originalMarkdown={markdown} verdicts={verdicts} />` (only if verdicts exist)

### `app/layout.tsx`

Root layout with fonts, metadata, and global fog background.

**Structure:**
- Load fonts with `next/font/google`: `Creepster` for display, `JetBrains Mono` for body
- Set metadata: `title: "Link Necromancer"`, `description: "Raise dead links from the grave"`
- Render global fog background (CSS gradients with slow animation in `app/globals.css`)

### `app/globals.css`

Tailwind base styles and custom keyframes.

**Contents:**
- Tailwind directives: `@tailwind base; @tailwind components; @tailwind utilities;`
- CSS variables for color palette (see `spooky-ui.md`)
- `@keyframes fog` (slow horizontal/vertical drift, 30-60s)
- `@keyframes rise` (tombstone fade-up from ground, 400ms ease-out)
- `@keyframes flicker` (optional candle flicker, 2s infinite)
- `@keyframes zombieHand` (translate + rotate, 600ms ease-out with overshoot)
- `@media (prefers-reduced-motion: reduce)` rules to disable animations

## Data Models

All data models are defined in `lib/types.ts` and shared between client and server.

### `LinkStatus`

A discriminated union representing the final classification of a link:

```typescript
type LinkStatus = 'alive' | 'dead' | 'restless';
```

- **alive**: Link is accessible (HTTP 2xx or 3xx after redirects)
- **dead**: Link is inaccessible (404, 410, 5xx, DNS failure, timeout, TLS error)
- **restless**: Link returned a status suggesting bot-blocking or uncertainty (401, 403, 429)

### `ExtractedLink`

A link occurrence with its exact source position in markdown:

```typescript
interface ExtractedLink {
  url: string;   // The URL as it appears in markdown
  start: number; // Byte offset where URL begins (inclusive)
  end: number;   // Byte offset where URL ends (exclusive)
}
```

**Invariants:**
- `start >= 0`
- `end > start`
- `markdown.slice(start, end) === url` for the markdown string this link was extracted from

### `Snapshot`

A Wayback Machine archived snapshot:

```typescript
interface Snapshot {
  url: string;       // Full Wayback snapshot URL (e.g., https://web.archive.org/web/20210101000000/...)
  timestamp: string; // ISO 8601 timestamp of snapshot (e.g., "2021-01-01T00:00:00Z")
}
```

### `LinkVerdict`

The result of checking a single link, returned by `/api/link`:

```typescript
interface LinkVerdict {
  url: string;           // Original URL that was checked
  status: LinkStatus;    // alive | dead | restless
  httpCode?: number;     // HTTP status code if check completed (e.g., 404, 200)
  finalUrl?: string;     // Final URL after following redirects (if different from original)
  snapshot?: Snapshot;   // Wayback snapshot if found (only for dead/restless)
  error?: string;        // Error message if check failed
}
```

**Optional field presence:**
- `httpCode`: Present if HTTP request completed (may be absent for DNS/timeout errors)
- `finalUrl`: Present if redirects occurred
- `snapshot`: Present if Wayback lookup succeeded (only performed for `dead` or `restless`)
- `error`: Present if check failed (SSRF block, timeout, DNS failure, etc.)

### `CheckResult`

Internal result from `lib/check.ts` (before Wayback lookup):

```typescript
interface CheckResult {
  status: LinkStatus;
  httpCode?: number;
  finalUrl?: string;
  error?: string;
}
```

Similar to `LinkVerdict` but without `url` or `snapshot` (those are added at the API layer).

### `ReplacementMap`

A map from original URLs to replacement URLs (typically Wayback snapshots):

```typescript
type ReplacementMap = Map<string, string>;
```

**Usage:**
- Key: original URL as it appears in markdown
- Value: Wayback snapshot URL to replace it with
- Only URLs present in the map are replaced; others are unchanged

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Property 1: Identity

*For any* markdown string, rewriting with an empty replacement map produces a result that is byte-for-byte identical to the input.

```
rewriteMarkdown(md, extractLinks(md).links, new Map()) === md
```

**Validates: Requirements 2.4, 9.1**

### Property 2: Offsets Are Exact

*For any* markdown string, every link returned by `extractLinks` satisfies the offset invariant: slicing the original markdown at the recorded offsets yields exactly the URL text that was extracted.

```
for all link in extractLinks(md).links: md.slice(link.start, link.end) === link.url
```

**Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.12, 9.2**

### Property 3: Only Links Change

*For any* markdown string and any replacement map, the text outside the replaced offset ranges in the rewritten markdown is byte-for-byte identical to the corresponding text in the original markdown.

```
Let replaced = links filtered to those whose url ∈ replacements.
For all character positions not covered by any [start, end) range in replaced:
  rewriteMarkdown(md, links, replacements)[position] === md[position]
```

**Validates: Requirements 2.1, 2.3, 9.3**

### Property 4: Round Trip

*For any* markdown string and any replacement map, extracting links from the rewritten markdown yields exactly the same URL list as extracting from the original, except that each URL present in the replacement map is substituted with its replacement, and the relative order of occurrences is preserved.

```
Let rewritten = rewriteMarkdown(md, links, replacements).
Let rewrittenLinks = extractLinks(rewritten).links.
For all i: rewrittenLinks[i].url === (replacements.get(links[i].url) ?? links[i].url)
```

**Validates: Requirements 9.4**

### Property 5: No Double Wrap

*For any* markdown string that already contains Wayback Machine URLs (i.e., the original markdown was the output of a previous rewrite), applying the same replacement map a second time produces output identical to applying it once.

```
Let rewritten = rewriteMarkdown(md, links, replacements).
Let rewrittenLinks = extractLinks(rewritten).links.
rewriteMarkdown(rewritten, rewrittenLinks, replacements) === rewritten
```

**Validates: Requirements 2.5, 9.5**

### Property 6: Code Is Inert

*For any* markdown string where every URL appears only inside fenced code blocks, indented code blocks, or inline code spans, `extractLinks` returns zero extracted links (the skipped count equals the total count of URLs in the input).

```
For any md where all_urls_are_in_code_blocks(md):
  extractLinks(md).links.length === 0
```

**Validates: Requirements 1.6, 1.7, 1.8, 9.6**

### Property 7: Classification Is Total

*For any* HTTP status code in the range 100–599, and for every known error type (`ENOTFOUND`, `ECONNREFUSED`, `ETIMEDOUT`, TLS errors, etc.), `classifyResponse` returns exactly one `LinkStatus` value and never throws or returns `undefined`.

```
For any code in [100..599]: classifyResponse(code) ∈ {'alive', 'dead', 'restless'}
For any error in known_error_kinds: classifyResponse(undefined, error) ∈ {'alive', 'dead', 'restless'}
```

**Validates: Requirements 3.13, 9.7**

### Property 8: Deduplication Preserves First-Seen Order

*For any* list of extracted links containing duplicate URLs, `uniqueUrls` returns a list where each URL appears exactly once, in the order of its first occurrence in the input.

```
For any links with duplicates:
  uniqueUrls(links).map(l => l.url) === [...new Set(links.map(l => l.url))]
  And: for each url, uniqueUrls returns the first ExtractedLink with that url
```

**Validates: Requirements 1.14**

### Property 9: Every Link Is Found

*For any* markdown assembled from known link fragments (inline links with or without a title, images, autolinks, bare URLs, reference definitions) mixed with plain text, inline code and fenced code, `extractLinks` returns exactly the URLs of the link fragments, in document order, each with offsets that slice back to the URL.

```
For any generated (markdown, expectedUrls):
  extractLinks(markdown).links.map(l => l.url) === expectedUrls
  And: for each link, markdown.slice(link.start, link.end) === link.url
```

Added after the first implementation: Properties 2 and 6 only constrain links that are returned, so they cannot catch a link that is silently skipped. This property failed immediately on the original extractor (`[a](http://a.com "a")`), which located URLs by searching from the end of the node and dropped links with titles.

**Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.12**

## Error Handling

### SSRF Guard Errors

When `assertPublicUrl` rejects a URL, it throws an error with a descriptive message (e.g., `"SSRF: private address blocked"`). The API route catches this error and returns HTTP 400 with the message in the `error` field. These errors are surfaced to the user on the tombstone card.

### HTTP Check Errors

Network errors from `checkLink` (DNS failures, connection refused, TLS errors, timeouts) are caught and classified by `classifyResponse`. The original error code is preserved as the `error` string in `CheckResult` for debugging. These are not fatal to the overall run; the tombstone for that link displays the error.

### Timeout Handling

Each URL check uses an `AbortController` with an 8-second timeout. When the timeout fires, the fetch is aborted and the error is classified as `dead`. This prevents the UI from hanging on slow/unresponsive servers.

### Redirect Errors

If a redirect target fails the SSRF guard, the check is classified as `dead` with an SSRF block error. If a redirect chain exceeds 5 hops, the check stops and classifies based on the last received response.

### Wayback Lookup Errors

If either Wayback API request fails (network error or non-JSON response), `findSnapshot` returns `null` rather than throwing. This avoids blocking the entire verdict on a Wayback lookup failure. The link is then displayed as "Lost Soul" rather than "Risen", which is a safe fallback.

### API Validation Errors

The API route returns HTTP 400 for:
- Missing `url` parameter
- URL rejected by SSRF guard
- URLs longer than 2048 characters

All other errors during checking return HTTP 200 with `error` and `status: 'dead'` in the JSON body, so the client can still render a tombstone.

### UI Error Isolation

Each URL is checked independently via `/api/link`. A failure for one URL (thrown exception, HTTP 4xx/5xx from the API) is caught per-item in `runWithConcurrency` and renders an error tombstone for that link. The remaining links in the queue continue checking.

### Client-Side Errors

If `extractLinks` throws (malformed markdown that crashes the remark parser), the error is caught in the page component and shown as a top-level alert. The graveyard is not rendered.

## Testing Strategy

### Unit Tests (`tests/*.test.ts`)

Each exported function in `lib/` has unit tests covering:
- **`extract.ts`**: Each link syntax type (inline, image, reference, autolink, bare URL); code block exclusion; `mailto:`, relative, and anchor skipping; `uniqueUrls` deduplication
- **`rewrite.ts`**: Empty map (identity); single replacement; multiple replacements; end-to-start order
- **`classify.ts`**: Each status code bucket (2xx, 3xx, 404, 410, 5xx, 401, 403, 429); each error type (ENOTFOUND, ECONNREFUSED, ETIMEDOUT, TLS)
- **`ssrf.ts`**: Each blocked IP range (loopback, private, link-local, unique-local, CGNAT, multicast); `localhost` by name; a valid public address
- **`check.ts`**: HEAD success; HEAD 405 fallback to GET; redirect chain; redirect SSRF block; timeout; 5-hop limit — all with mocked fetch
- **`wayback.ts`**: Availability API hit; availability API miss + CDX hit; both miss; caching (second call with same URL returns cached, mock not called twice)
- **`pool.ts`**: Concurrency is not exceeded; all items complete; order of results

Unit tests use mocked fetch and DNS resolver functions; no real network calls are made.

### Property-Based Tests (`tests/*.property.test.ts`)

Built with **fast-check** at minimum 100 iterations per property. Each test references its design property in a comment tag with format: `Feature: link-necromancer, Property N: <text>`.

**Generators needed:**
- `arbUrl`: arbitrary `http://` or `https://` URL with valid hostname and path
- `arbInlineLink`: `[${text}](${url})` markdown fragment
- `arbImageLink`: `![${alt}](${url})` markdown fragment
- `arbRefDefinition`: `[${id}]: ${url}` markdown fragment
- `arbAutolink`: `<${url}>` markdown fragment
- `arbFencedCodeBlock`: `` ``` `` + content including URLs + `` ``` ``
- `arbInlineCode`: backtick-wrapped content including URLs
- `arbMarkdown`: mix of plain text, inline links, images, references, bare URLs, and code blocks
- `arbReplacementMap`: `Map<string, string>` where keys come from extracted links
- `arbHttpCode`: integer in range 100–599

**Property 1 (Identity):**
- `fc.property(arbMarkdown, md => rewriteMarkdown(md, extractLinks(md).links, new Map()) === md)`

**Property 2 (Offsets Are Exact):**
- `fc.property(arbMarkdown, md => extractLinks(md).links.every(l => md.slice(l.start, l.end) === l.url))`

**Property 3 (Only Links Change):**
- `fc.property(arbMarkdown, arbReplacementMap, (md, map) => { const result = rewriteMarkdown(...); check that all positions not in replaced ranges are identical })`

**Property 4 (Round Trip):**
- `fc.property(arbMarkdown, arbReplacementMap, (md, map) => { const rewritten = rewriteMarkdown(...); check extracted URLs from rewritten match substituted original list })`

**Property 5 (No Double Wrap):**
- `fc.property(arbMarkdown, arbReplacementMap, (md, map) => { const once = rewriteMarkdown(...); const twice = rewriteMarkdown(once, ...); once === twice })`

**Property 6 (Code Is Inert):**
- `fc.property(fc.array(fc.oneof(arbFencedCodeBlock, arbInlineCode)), blocks => { const md = blocks.join('\n'); extractLinks(md).links.length === 0 })`

**Property 7 (Classification Is Total):**
- `fc.property(fc.integer({min: 100, max: 599}), code => ['alive', 'dead', 'restless'].includes(classifyResponse(code)))`
- `fc.property(fc.constantFrom(...knownErrorCodes), err => ['alive', 'dead', 'restless'].includes(classifyResponse(undefined, err)))`

**Property 8 (Deduplication Preserves First-Seen Order):**
- `fc.property(fc.array(arbExtractedLink), links => { const unique = uniqueUrls(links); check each URL appears once and matches first occurrence })`

### Integration / Smoke Tests

The following are verified with example-based tests using mocked HTTP:
- `/api/link` returns HTTP 400 for missing URL and SSRF-blocked URLs
- `/api/link` returns `status: 'dead'` with `snapshot` for a URL returning 404 with a mocked Wayback response
- Full concurrency pool: 10 items with limit 3 completes all and respects concurrency
- Sample markdown: `extractLinks(SAMPLE_MARKDOWN)` returns the 8 expected URLs and 0 from the code block

### UI Tests

Not included in the automated suite for this MVP (scope is kept small for hackathon). Visual states, animations, and mobile layout are verified manually. The `prefers-reduced-motion` media query is verified in CSS by review.

