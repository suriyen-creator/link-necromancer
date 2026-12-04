# Implementation Plan: Link Necromancer

## Overview

This plan builds Link Necromancer as a thin vertical slice first: types → extraction → rewriting → classification → checking → Wayback lookup → API route → minimal UI → property tests → polish. The app will be deployable early with basic functionality, with animations and UI polish added last. Each module's property-based tests follow immediately after implementation to catch errors early.

## Tasks

- [x] 1. Set up project structure and shared types
  - Install dependencies: `next`, `react`, `react-dom`, `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `tailwindcss`, `postcss`, `autoprefixer`, `unified`, `remark-parse`, `remark-gfm`, `unist-util-visit`, `ipaddr.js`, `vitest`, `@vitest/ui`, `fast-check`
  - Create `tsconfig.json` with `strict: true`
  - Create `tailwind.config.ts` and `postcss.config.js`
  - Create `vitest.config.ts` for test configuration
  - Create `lib/types.ts` with all shared TypeScript types: `LinkStatus`, `ExtractedLink`, `Snapshot`, `LinkVerdict`, `CheckResult`, `ExtractionResult`, `ReplacementMap`, `DnsResolver`, `CheckDependencies`, `WaybackDependencies`
  - _Requirements: All (foundational types)_

- [x] 2. Implement link extraction module
  - [x] 2.1 Create `lib/extract.ts` with `extractLinks` and `uniqueUrls` functions
    - Parse markdown AST with `unified`, `remark-parse`, and `remark-gfm`
    - Walk AST with `unist-util-visit` to find `link`, `image`, `definition`, `autolink`, and `url` nodes
    - Skip nodes with `code`, `inlineCode`, or `blockCode` ancestors
    - Extract URL text and adjust offsets to point at URL only (not entire link node)
    - Filter out `mailto:`, relative URLs, and fragment-only URLs
    - Return `ExtractionResult` with `links` array and `skippedCount`
    - Implement `uniqueUrls` to deduplicate by URL while preserving first-seen order
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 1.10, 1.11, 1.12, 1.13, 1.14_

  - [x]* 2.2 Write unit tests for `lib/extract.ts`
    - Test each link syntax: inline, image, reference definition, autolink, bare URL
    - Test code block exclusion: fenced, indented, inline code
    - Test skipping: `mailto:`, relative URLs, `#` fragments
    - Test `uniqueUrls` deduplication and first-seen order
    - _Requirements: 1.1-1.14_

  - [x]* 2.3 Write property test: Offsets Are Exact (Property 2)
    - **Property 2: Offsets Are Exact**
    - **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.12, 9.2**
    - Generate arbitrary markdown with `fc.lorem()`, inline links, images, references, bare URLs
    - For every extracted link, verify `markdown.slice(link.start, link.end) === link.url`
    - _Requirements: 9.2_

  - [x]* 2.4 Write property test: Code Is Inert (Property 6)
    - **Property 6: Code Is Inert**
    - **Validates: Requirements 1.6, 1.7, 1.8, 9.6**
    - Generate markdown containing only fenced code blocks and inline code with URLs inside
    - Verify `extractLinks(markdown).links.length === 0`
    - _Requirements: 9.6_

  - [x]* 2.5 Write property test: Deduplication Preserves First-Seen Order (Property 8)
    - **Property 8: Deduplication Preserves First-Seen Order**
    - **Validates: Requirements 1.14**
    - Generate arrays of `ExtractedLink` with duplicate URLs
    - Verify `uniqueUrls` returns each URL once in first-seen order
    - _Requirements: 1.14_

  - [x]* 2.6 Write property test: Every Link Is Found (Property 9)
    - **Property 9: Every Link Is Found**
    - **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.12**
    - Generate markdown from known link fragments (inline, inline with title, image, autolink, bare URL, reference definition) mixed with text and code
    - Verify `extractLinks` returns exactly the generated URLs, in order, with exact offsets
    - Added after review: Properties 2 and 6 only checked links that *were* found, so a link that was silently dropped could never fail them. Property 9 failed on the first run (`[a](http://a.com "a")`, a link with a title, was dropped) and drove the fix in `lib/extract.ts`.
    - _Requirements: 1.1-1.5, 1.12, 9.2_

- [x] 3. Implement markdown rewriting module
  - [x] 3.1 Create `lib/rewrite.ts` with `rewriteMarkdown` function
    - Accept markdown string, extracted links array, and replacement map
    - Filter links to those whose URL is in the replacement map
    - Sort filtered links by `start` offset in descending order
    - Replace each URL by string slicing from end to start
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x]* 3.2 Write unit tests for `lib/rewrite.ts`
    - Test empty replacement map (identity)
    - Test single replacement
    - Test multiple replacements in correct order
    - Test preservation of text outside replaced ranges
    - _Requirements: 2.1-2.5_

  - [x]* 3.3 Write property test: Identity (Property 1)
    - **Property 1: Identity**
    - **Validates: Requirements 2.4, 9.1**
    - Generate arbitrary markdown
    - Verify `rewriteMarkdown(md, extractLinks(md).links, new Map()) === md`
    - _Requirements: 9.1_

  - [x]* 3.4 Write property test: Only Links Change (Property 3)
    - **Property 3: Only Links Change**
    - **Validates: Requirements 2.1, 2.3, 9.3**
    - Generate arbitrary markdown and replacement map
    - Verify text outside replaced offset ranges is byte-for-byte identical
    - _Requirements: 9.3_

  - [x]* 3.5 Write property test: Round Trip (Property 4)
    - **Property 4: Round Trip**
    - **Validates: Requirements 9.4**
    - Generate arbitrary markdown and replacement map
    - Rewrite, then extract from rewritten markdown
    - Verify extracted URLs match original URLs with replacements substituted
    - _Requirements: 9.4_

  - [x]* 3.6 Write property test: No Double Wrap (Property 5)
    - **Property 5: No Double Wrap**
    - **Validates: Requirements 2.5, 9.5**
    - Generate markdown with Wayback URLs and replacement map
    - Apply replacement map twice
    - Verify second application produces identical output to first
    - _Requirements: 9.5_

- [x] 4. Implement link status classification module
  - [x] 4.1 Create `lib/classify.ts` with `classifyResponse` function
    - Map HTTP status codes: 2xx/3xx → alive, 404/410/5xx → dead, 401/403/429 → restless
    - Map error codes: DNS errors, connection refused, TLS errors, timeouts → dead or restless
    - Ensure every code 100-599 and known error type maps to exactly one status
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.12, 3.13_

  - [x]* 4.2 Write unit tests for `lib/classify.ts`
    - Test each status code bucket: 2xx, 3xx, 404, 410, 5xx, 401, 403, 429, other 4xx, 1xx
    - Test each error type: ENOTFOUND, ECONNREFUSED, ETIMEDOUT, CERT_HAS_EXPIRED, etc.
    - _Requirements: 3.1-3.13_

  - [x]* 4.3 Write property test: Classification Is Total (Property 7)
    - **Property 7: Classification Is Total**
    - **Validates: Requirements 3.13, 9.7**
    - Generate HTTP codes 100-599
    - Generate known error codes
    - Verify `classifyResponse` always returns exactly one of `alive | dead | restless`
    - _Requirements: 9.7_

- [x] 5. Implement SSRF protection module
  - [x] 5.1 Create `lib/ssrf.ts` with `assertPublicUrl` function
    - Parse URL to extract hostname
    - Reject `localhost` by name
    - Resolve hostname to IPv4 and IPv6 addresses
    - Check each IP against blocked ranges: loopback, private, link-local, unique-local, CGNAT, zero conf, multicast
    - Use `ipaddr.js` for IP range checks
    - Throw descriptive error if URL is blocked
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9_

  - [x]* 5.2 Write unit tests for `lib/ssrf.ts`
    - Test each blocked range with mocked DNS resolver
    - Test `localhost` by name
    - Test a valid public address (should pass)
    - Test error message clarity
    - _Requirements: 4.1-4.9_

- [x] 6. Implement link checking module
  - [x] 6.1 Create `lib/check.ts` with `checkLink` function
    - Accept URL and injected dependencies (fetchFn, resolver)
    - Reject URLs longer than 2048 characters
    - Call `assertPublicUrl` for SSRF guard
    - Create `AbortController` with 8-second timeout
    - Try HEAD request first with User-Agent header
    - Handle redirects manually with `redirect: 'manual'`, max 5 hops
    - Guard each redirect hop with SSRF check
    - Fallback to GET if HEAD returns 405/501 or fails unexpectedly
    - Abort GET response body after headers arrive
    - Classify result with `classifyResponse`
    - Return `CheckResult` with status, httpCode, finalUrl, error
    - _Requirements: 4.10, 4.11, 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19, 4.20_

  - [x]* 6.2 Write unit tests for `lib/check.ts`
    - Mock fetch and DNS resolver
    - Test HEAD success
    - Test HEAD 405 fallback to GET
    - Test redirect chain (verify SSRF guard on each hop)
    - Test redirect SSRF block
    - Test timeout with AbortController
    - Test 5-hop limit
    - Test URL length rejection
    - _Requirements: 4.10-4.20_

- [x] 7. Implement Wayback Machine lookup module
  - [x] 7.1 Create `lib/wayback.ts` with `findSnapshot` function
    - Accept URL and injected fetchFn
    - Maintain module-level cache `Map<string, WaybackSnapshot | null>`
    - Query availability API: `https://archive.org/wayback/available?url=...`
    - Accept snapshot only if `archived_snapshots.closest.status === "200"`
    - Fallback to CDX API: `https://web.archive.org/cdx/search/cdx?url=...&output=json&filter=statuscode:200&fl=timestamp,original&limit=-1`
    - Parse CDX response (array of arrays), take last row
    - Construct snapshot URL: `https://web.archive.org/web/<timestamp>/<original>`
    - Normalize `http://` to `https://` in original URL
    - Return `WaybackSnapshot | null`
    - Cache results (hit or miss)
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9_

  - [x]* 7.2 Write unit tests for `lib/wayback.ts`
    - Mock fetch
    - Test availability API hit (200 status snapshot)
    - Test availability API miss, CDX API hit
    - Test both APIs miss (return null)
    - Test caching: second call with same URL uses cache, mock not called twice
    - Test http → https normalization
    - _Requirements: 5.1-5.9_

- [x] 8. Implement client-side concurrency pool
  - [x] 8.1 Create `lib/pool.ts` with `runWithConcurrency` function
    - Accept items array, concurrency limit, and worker function
    - Use queue and pool of active promises
    - Start `limit` workers initially
    - As each worker completes, start the next one from the queue
    - Collect results as they arrive (order not guaranteed)
    - Return all results when queue is empty
    - _Requirements: 7.6_

  - [x]* 8.2 Write unit tests for `lib/pool.ts`
    - Test that concurrency limit is respected (track max active count)
    - Test that all items are processed
    - Test result collection (all results present)
    - _Requirements: 7.6_

- [x] 9. Create demo sample content
  - [x] 9.1 Create `lib/sample.ts` with `SAMPLE_MARKDOWN` export
    - Write short markdown styled as an abandoned project README
    - Include section headers, badges, and inline code (not containing URLs)
    - Include 8 URLs per requirement: github.com, developer.mozilla.org, david-dm.org, gemnasium.com, bitbucket.org/pypy/pypy, ohloh.net, geocities.com/SiliconValley/, google.com/reader/
    - Place one URL inside a fenced code block
    - Keep total length under 1000 characters
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9, 8.10_

  - [x]* 9.2 Write smoke test for sample markdown
    - Verify `extractLinks(SAMPLE_MARKDOWN)` returns exactly 8 URLs
    - Verify 0 URLs extracted from code blocks
    - _Requirements: 8.1-8.10_

- [x] 10. Implement API route
  - [x] 10.1 Create `app/api/link/route.ts` with GET handler
    - Extract `url` from query parameters
    - Return HTTP 400 if `url` is missing or empty
    - Call `checkLink` with Node.js `dns.promises` resolver and native `fetch`
    - Catch SSRF errors and return HTTP 400 with error message
    - If status is `dead` or `restless`, call `findSnapshot`
    - Build `LinkVerdict` with url, status, httpCode, finalUrl, snapshot, error
    - Return JSON response
    - Add CORS headers for local development
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10_

  - [x]* 10.2 Write integration tests for API route
    - Mock fetch and DNS resolver (use test doubles)
    - Test HTTP 400 for missing URL
    - Test HTTP 400 for SSRF-blocked URL
    - Test HTTP 200 with `status: 'dead'` and `snapshot` for 404 URL with mocked Wayback response
    - Test HTTP 200 with `status: 'alive'` for 200 URL
    - _Requirements: 6.1-6.10_

- [x] 11. Set up Next.js app structure
  - [x] 11.1 Create `app/layout.tsx` with root layout
    - Load fonts with `next/font/google`: `Creepster` for display (optional), `JetBrains Mono` for body
    - Set metadata: `title: "Link Necromancer"`, `description: "Raise dead links from the grave"`
    - Render `{children}` with minimal HTML structure
    - _Requirements: 7.25_

  - [x] 11.2 Create `app/globals.css` with Tailwind directives (no animations yet)
    - Add Tailwind directives: `@tailwind base; @tailwind components; @tailwind utilities;`
    - Define CSS variables for color palette from spooky-ui.md
    - Set basic body styles (background: `--night`, text: `--bone`)
    - _Requirements: 7.25_

- [x] 12. Build minimal UI components (no animations)
  - [x] 12.1 Create `components/MarkdownInput.tsx` (client component)
    - Accept props: `value`, `onChange`, `onLoadSample`, `onCheck`, `disabled`
    - Render textarea with `value` and `onChange`
    - Render button "Summon a cursed README" → calls `onLoadSample`
    - Render button "Raise the Dead" → calls `onCheck`
    - Disable buttons when `disabled` is true
    - Basic Tailwind styling (no spooky effects yet)
    - _Requirements: 7.1, 7.2, 7.3_

  - [x] 12.2 Create `components/Tombstone.tsx` (client component)
    - Accept prop: `verdict: LinkVerdict`
    - Render card with background `--crypt` and border `--stone`
    - Display status label (spooky name + subtitle) based on status:
      - alive → "Still Breathing" / "Link works" / color `--pulse`
      - risen → "Risen" / "Dead, restored from Wayback Machine" / color `--ecto`
      - lost → "Lost Soul" / "Dead, no archived copy found" / color `--blood`
      - restless → "Restless Spirit" / "Could not confirm it is alive" / color `--candle`
    - Display URL (truncate middle for long URLs, full URL in `title` attribute)
    - Display error message if `verdict.error` present
    - No animations yet
    - _Requirements: 7.8, 7.9, 7.10, 7.11, 7.12, 7.23_

  - [x] 12.3 Create `components/Graveyard.tsx` (client component)
    - Accept prop: `verdicts: LinkVerdict[]`
    - Compute counts for each status: alive, risen, lost, restless
    - Render summary bar: `X breathing · Y risen · Z lost · W restless`
    - Render responsive grid (1 column mobile, 2-4 desktop) of `Tombstone` components
    - Basic Tailwind layout
    - _Requirements: 7.7, 7.13, 7.25_

  - [x] 12.4 Create `components/ResultPanel.tsx` (client component)
    - Accept props: `originalMarkdown`, `verdicts`
    - Manage state for per-link include toggles (default: dead on, restless off)
    - Render section "Link Replacement Options" with toggles:
      - alive → disabled, always excluded
      - dead → enabled, default on
      - restless → enabled, default off
      - lost → disabled, always excluded
    - Compute `repairedMarkdown` by calling `rewriteMarkdown` with selected toggles
    - Render diff view (simple side-by-side or unified)
    - Render "Copy" button → copy to clipboard with `navigator.clipboard.writeText`
    - Render "Download" button → trigger download with `<original>.resurrected.md` or `README.resurrected.md`
    - _Requirements: 7.14, 7.15, 7.16, 7.17, 7.18, 7.19, 7.20, 7.21, 7.22_

- [x] 13. Wire up main page with progressive checking
  - [x] 13.1 Create `app/page.tsx` with client-side state
    - Import `SAMPLE_MARKDOWN` from `lib/sample.ts`
    - Manage state: markdown input, verdicts array, loading flag
    - Render `<MarkdownInput />` with handlers:
      - `onLoadSample` → set markdown to `SAMPLE_MARKDOWN`
      - `onCheck` → extract links, deduplicate, limit to 150, start checking
    - When "Raise the Dead" clicked:
      - Call `extractLinks`, then `uniqueUrls`
      - If more than 150 unique links, show warning and stop
      - Use `runWithConcurrency(links, 5, checkLink)` where `checkLink` calls `/api/link?url=...`
      - As each verdict arrives, append to `verdicts` state
      - Catch per-item errors and render error tombstone
    - Render `<Graveyard verdicts={verdicts} />` while checking in progress
    - Render `<ResultPanel originalMarkdown={markdown} verdicts={verdicts} />` when verdicts exist
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.23, 7.24_

- [x] 14. Checkpoint - Deploy MVP and verify end-to-end
  - Run `npm run build` to verify production build passes
  - Deploy to Vercel (or test locally with `npm run dev`)
  - Load the app, click "Summon a cursed README", then "Raise the Dead"
  - Verify all 8 links are checked and results appear progressively
  - Verify tombstone states match expected (alive, risen, lost, restless)
  - Verify diff view, toggles, Copy and Download work
  - Ensure all tests pass with `npm test`
  - Ask the user if questions arise

- [x] 15. Add UI polish: animations and spooky effects
  - [x] 15.1 Add keyframes to `app/globals.css`
    - `@keyframes fog`: slow horizontal/vertical drift, 30-60s duration
    - `@keyframes rise`: tombstone fade-up from ground, 400ms ease-out
    - `@keyframes flicker`: candle flicker, 2s infinite (optional)
    - `@keyframes zombieHand`: translate + rotate, 600ms ease-out with overshoot
    - Add `@media (prefers-reduced-motion: reduce)` rules to disable animations
    - _Requirements: 7.26_

  - [x] 15.2 Apply fog background to `app/layout.tsx`
    - Add CSS gradients with `fog` animation to body or root div
    - Ensure fog is subtle and does not interfere with readability
    - _Requirements: 7.26_

  - [x] 15.3 Create `components/ZombieHand.tsx` (client component)
    - Render inline SVG with hand shape (fingers, palm)
    - Apply `zombieHand` animation (translate from below, rotate, overshoot)
    - Respect `prefers-reduced-motion: reduce` (render without animation)
    - _Requirements: 7.10, 7.26_

  - [x] 15.4 Add rise animation to `Tombstone.tsx`
    - Apply `rise` keyframe animation when card first renders
    - Stagger animation with CSS `animation-delay` based on index
    - If status is `risen`, include `<ZombieHand />` component
    - Respect `prefers-reduced-motion: reduce`
    - _Requirements: 7.7, 7.10, 7.26_

- [x] 16. Final polish and accessibility
  - [x] 16.1 Improve mobile responsiveness
    - Test on small screens (320px width)
    - Ensure graveyard grid is 1 column on mobile, 2-4 on desktop
    - Ensure buttons and text are readable and tappable on mobile
    - _Requirements: 7.25_

  - [x] 16.2 Add loading states and error handling
    - Show loading spinner or skeleton while checking in progress
    - Display top-level error alert if `extractLinks` throws
    - Ensure per-link errors show on tombstone and don't stop other checks
    - _Requirements: 7.23, 7.24_

  - [x] 16.3 Add tooltips and accessibility labels
    - Ensure spooky labels have plain-language tooltips or subtitles
    - Add `aria-label` to buttons and interactive elements
    - Verify keyboard navigation works for all interactive elements
    - Test with screen reader (basic verification)
    - _Requirements: 7.8, 7.9, 7.11, 7.12_

  - [x] 16.4 Add URL truncation with tooltip
    - Truncate long URLs in the middle (e.g., `https://example.com/.../path`)
    - Show full URL in `title` attribute or tooltip on hover
    - _Requirements: 7.8, 7.9, 7.11, 7.12_

- [x] 17. Final checkpoint - Production ready
  - Run `npm run build` and ensure no errors or warnings
  - Run `npm test` and ensure all unit and property tests pass
  - Run `npm run lint` and fix any linting issues
  - Deploy to Vercel and verify production deployment works
  - Test with a real README from GitHub (paste raw markdown)
  - Verify no console errors in browser
  - Ensure all tests pass, ask the user if questions arise

- [x] 18. Load markdown from a GitHub URL (post-spec addition)
  - `lib/github.ts`: `parseGithubSource` (repo, tree, blob and raw URLs) and `fetchGithubMarkdown` (REST API README endpoint, base64 → UTF-8; raw files fetched directly)
  - Input field above the textarea; errors shown in the existing alert
  - Unit tests for parsing, decoding and error messages (`tests/github.test.ts`)
  - _Requirements: 10.1-10.5_

- [x] 19. Day and night faces (post-spec addition)
  - `<html data-theme>` with an inline boot script; `Say` renders both copies and CSS hides one
  - Light switch with lightning transition; flashlight and hidden epitaphs at night
  - `DAY_LABELS` in `lib/verdict.ts`, tested to contain no graveyard vocabulary
  - Verified desktop and mobile in both faces with no console errors
  - _Requirements: 11.1-11.5_

- [x] 20. Graveyard census
  - `scripts/census.mts` runs folders of READMEs through the live API; results and method in `docs/CENSUS.md`

## Who executed which task

- Tasks 1, 2.1-2.5, 3.1, 3.2 and 4.1 were executed by Kiro (CLI, spec task orchestrator); see `tasks.meta.json` for the execution history.
- Kiro's monthly usage limit was reached during task 3.3. The remaining tasks were implemented by Claude Code, following this spec, its properties and the steering files. Spec changes made along the way are recorded in place: Property 9 (task 2.6), requirement 6.9/6.12 (restless links keep their own label), and the post-spec additions Requirements 10-11 / tasks 18-20, recorded in the spec on the day they were built.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP, but they are strongly recommended for correctness verification
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at key milestones (MVP deployed, final polish complete)
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The thin vertical slice approach ensures the app is deployable after task 14, with polish added in tasks 15-17

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.4", "2.5", "2.6", "3.1"] },
    { "id": 3, "tasks": ["3.2", "3.3", "3.4", "3.5", "3.6", "4.1"] },
    { "id": 4, "tasks": ["4.2", "4.3", "5.1"] },
    { "id": 5, "tasks": ["5.2", "6.1"] },
    { "id": 6, "tasks": ["6.2", "7.1"] },
    { "id": 7, "tasks": ["7.2", "8.1"] },
    { "id": 8, "tasks": ["8.2", "9.1"] },
    { "id": 9, "tasks": ["9.2", "10.1"] },
    { "id": 10, "tasks": ["10.2", "11.1"] },
    { "id": 11, "tasks": ["11.2"] },
    { "id": 12, "tasks": ["12.1", "12.2", "12.3", "12.4"] },
    { "id": 13, "tasks": ["13.1"] },
    { "id": 14, "tasks": ["14"] },
    { "id": 15, "tasks": ["15.1"] },
    { "id": 16, "tasks": ["15.2", "15.3"] },
    { "id": 17, "tasks": ["15.4"] },
    { "id": 18, "tasks": ["16.1", "16.2", "16.3", "16.4"] },
    { "id": 19, "tasks": ["17"] }
  ]
}
```
