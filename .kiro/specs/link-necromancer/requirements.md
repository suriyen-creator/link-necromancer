# Requirements Document

## Introduction

Link Necromancer is a web application that detects and repairs broken links in markdown documents by replacing them with archived snapshots from the Wayback Machine. The system accepts markdown content, identifies dead links, retrieves archived versions when available, and returns repaired markdown with dead links replaced by their archived counterparts. This tool addresses link rot in documentation, particularly for open-source projects whose READMEs and documentation contain links that have become unavailable over time.

The MVP scope covers essential link extraction, checking, archival lookup, and markdown rewriting functionality, with a progressive web UI that displays results as they arrive. The system operates without authentication, databases, or paid services, using only public Wayback Machine APIs.

## Glossary

- **Link_Extractor**: The markdown parsing module that identifies URLs and their source positions
- **Link_Checker**: The HTTP verification module that determines if a URL is accessible
- **Wayback_Lookup**: The module that queries the Internet Archive for archived snapshots
- **Markdown_Rewriter**: The module that replaces URLs in markdown by offset position
- **Link_API**: The HTTP endpoint that checks a single URL and performs Wayback lookup
- **Graveyard_UI**: The visual grid display that shows the status of each checked link
- **Result_Panel**: The UI component that shows diff, toggles, and download options
- **Demo_Sample**: The pre-built example markdown containing known dead and alive links
- **SSRF_Guard**: The security module that rejects requests to private or local networks
- **Concurrency_Pool**: The client-side batching mechanism that limits parallel API calls
- **Link_Status**: One of: `alive` (accessible), `dead` (inaccessible), `restless` (blocked or uncertain)
- **Tombstone**: A UI card representing a single link's check result
- **Snapshot**: An archived version of a URL from the Wayback Machine
- **User_Agent**: The HTTP header identifying the tool making requests
- **Redirect_Hop**: One step in a chain of HTTP redirects
- **Source_Offset**: The start and end byte positions of a URL in markdown text
- **Replacement_Map**: A mapping from original URLs to their Wayback counterparts

## Requirements

### Requirement 1: Extract Links from Markdown

**User Story:** As a developer, I want the system to find all HTTP(S) URLs in my markdown document, so that each link can be checked for availability.

#### Acceptance Criteria

1. WHEN markdown contains inline links of the form `[text](url)`, THE Link_Extractor SHALL extract the URL with its source offsets
2. WHEN markdown contains image links of the form `![alt](url)`, THE Link_Extractor SHALL extract the URL with its source offsets
3. WHEN markdown contains reference definitions of the form `[id]: url`, THE Link_Extractor SHALL extract the URL with its source offsets
4. WHEN markdown contains autolinks of the form `<url>`, THE Link_Extractor SHALL extract the URL with its source offsets
5. WHEN markdown contains GFM bare URLs starting with `http://` or `https://`, THE Link_Extractor SHALL extract the URL with its source offsets
6. WHEN a URL appears inside a fenced code block delimited by triple backticks, THE Link_Extractor SHALL skip that URL
7. WHEN a URL appears inside an indented code block (four spaces or one tab), THE Link_Extractor SHALL skip that URL
8. WHEN a URL appears inside inline code delimited by single or double backticks, THE Link_Extractor SHALL skip that URL
9. WHEN markdown contains a `mailto:` URL, THE Link_Extractor SHALL skip that URL
10. WHEN markdown contains a relative URL not starting with `http://` or `https://`, THE Link_Extractor SHALL skip that URL
11. WHEN markdown contains a URL fragment beginning with `#`, THE Link_Extractor SHALL skip that URL
12. FOR ALL extracted links, THE Link_Extractor SHALL return a structure where `markdown.slice(start, end)` equals the raw URL text
13. WHEN extraction completes, THE Link_Extractor SHALL report the count of skipped URLs
14. THE Link_Extractor SHALL provide a `uniqueUrls` function that removes duplicate URLs while preserving first-seen order

### Requirement 2: Rewrite Markdown by Offset

**User Story:** As a developer, I want dead links replaced only where they appear in my document, so that the rest of my markdown remains unchanged.

#### Acceptance Criteria

1. WHEN given markdown text, extracted links, and a replacement map, THE Markdown_Rewriter SHALL replace only URLs present in the map
2. WHEN processing replacements, THE Markdown_Rewriter SHALL apply changes from the end of the string to the beginning
3. FOR ALL text outside replaced offset ranges, THE Markdown_Rewriter SHALL preserve the original content byte-for-byte
4. WHEN no replacements are provided, THE Markdown_Rewriter SHALL return the original markdown unchanged
5. WHEN a Wayback URL is passed as input markdown and the same replacement map is applied again, THE Markdown_Rewriter SHALL produce identical output

### Requirement 3: Classify Link Status

**User Story:** As a user, I want to know whether each link is alive, dead, or uncertain, so that I can decide which links to replace.

#### Acceptance Criteria

1. WHEN an HTTP response has a status code in the range 200-299, THE Link_Checker SHALL classify the link as `alive`
2. WHEN an HTTP response has a status code in the range 300-399, THE Link_Checker SHALL classify the link as `alive`
3. WHEN an HTTP response has a status code 404, THE Link_Checker SHALL classify the link as `dead`
4. WHEN an HTTP response has a status code 410, THE Link_Checker SHALL classify the link as `dead`
5. WHEN an HTTP response has a status code in the range 500-599, THE Link_Checker SHALL classify the link as `dead`
6. WHEN a DNS lookup fails for a URL, THE Link_Checker SHALL classify the link as `dead`
7. WHEN a connection is refused for a URL, THE Link_Checker SHALL classify the link as `dead`
8. WHEN a TLS handshake fails for a URL, THE Link_Checker SHALL classify the link as `dead`
9. WHEN an HTTP request times out after 8 seconds, THE Link_Checker SHALL classify the link as `dead`
10. WHEN an HTTP response has a status code 401, THE Link_Checker SHALL classify the link as `restless`
11. WHEN an HTTP response has a status code 403, THE Link_Checker SHALL classify the link as `restless`
12. WHEN an HTTP response has a status code 429, THE Link_Checker SHALL classify the link as `restless`
13. FOR ALL HTTP status codes 100-599 and known error types, THE Link_Checker SHALL map to exactly one Link_Status

### Requirement 4: Check Links with SSRF Protection

**User Story:** As a system administrator, I want all link checks to reject private and local network addresses, so that the tool cannot be used to scan internal infrastructure.

#### Acceptance Criteria

1. BEFORE making any HTTP request, THE SSRF_Guard SHALL resolve the hostname to IP addresses
2. WHEN a hostname resolves to a loopback address (127.0.0.0/8 or ::1), THE SSRF_Guard SHALL reject the request
3. WHEN a hostname resolves to a private address (10.0.0.0/8, 172.16.0.0/12, or 192.168.0.0/16), THE SSRF_Guard SHALL reject the request
4. WHEN a hostname resolves to a link-local address (169.254.0.0/16 or fe80::/10), THE SSRF_Guard SHALL reject the request
5. WHEN a hostname resolves to a unique local address (fc00::/7), THE SSRF_Guard SHALL reject the request
6. WHEN a hostname resolves to a CGNAT address (100.64.0.0/10), THE SSRF_Guard SHALL reject the request
7. WHEN a hostname resolves to 0.0.0.0/8, THE SSRF_Guard SHALL reject the request
8. WHEN a hostname resolves to a multicast address, THE SSRF_Guard SHALL reject the request
9. WHEN a hostname is `localhost`, THE SSRF_Guard SHALL reject the request
10. WHEN checking a URL, THE Link_Checker SHALL send an HTTP HEAD request first
11. WHEN an HTTP HEAD request returns status 405 or 501, THE Link_Checker SHALL retry once with GET
12. WHEN an HTTP HEAD request fails unexpectedly, THE Link_Checker SHALL retry once with GET
13. WHEN using GET as a fallback, THE Link_Checker SHALL abort reading the response body after headers arrive
14. WHEN an HTTP response includes a redirect status (3xx), THE Link_Checker SHALL follow redirects manually
15. WHEN following a redirect, THE Link_Checker SHALL apply the SSRF_Guard to the redirect target URL
16. WHEN a redirect chain exceeds 5 hops, THE Link_Checker SHALL stop and classify based on the last response
17. WHEN making an HTTP request, THE Link_Checker SHALL abort after an 8-second timeout
18. WHEN a URL exceeds 2048 characters, THE Link_Checker SHALL reject it
19. WHEN making an HTTP request, THE Link_Checker SHALL send a User_Agent header identifying the tool
20. THE Link_Checker SHALL accept injected DNS resolver and fetch functions for testability

### Requirement 5: Look Up Wayback Machine Snapshots

**User Story:** As a user, I want dead links replaced with Wayback Machine archives when available, so that I can still access the content.

#### Acceptance Criteria

1. WHEN looking up a URL, THE Wayback_Lookup SHALL query `https://archive.org/wayback/available?url=<encoded>`
2. WHEN the availability API returns a result with `archived_snapshots.closest.status === "200"`, THE Wayback_Lookup SHALL accept that snapshot
3. WHEN the availability API does not return a 200-status snapshot, THE Wayback_Lookup SHALL query the CDX API
4. WHEN querying the CDX API, THE Wayback_Lookup SHALL use `https://web.archive.org/cdx/search/cdx?url=<encoded>&output=json&filter=statuscode:200&fl=timestamp,original&limit=-1`
5. WHEN a 200-status snapshot is found, THE Wayback_Lookup SHALL return a snapshot URL in the form `https://web.archive.org/web/<timestamp>/<original-url>`
6. WHEN constructing a snapshot URL and the original URL uses `http://`, THE Wayback_Lookup SHALL normalize it to `https://`
7. WHEN no 200-status snapshot exists, THE Wayback_Lookup SHALL return null
8. THE Wayback_Lookup SHALL cache lookup results in a module-level Map for the lifetime of the function instance
9. THE Wayback_Lookup SHALL accept an injected fetch function for testability

### Requirement 6: Provide Link Check API

**User Story:** As a frontend client, I want to check a single link and receive its status and Wayback snapshot in one call, so that I can progressively display results.

#### Acceptance Criteria

1. THE Link_API SHALL expose a GET endpoint at `/api/link`
2. WHEN a request includes a `url` query parameter, THE Link_API SHALL URL-decode and check that URL
3. WHEN a URL check completes, THE Link_API SHALL return a JSON object with `url` and `status` properties
4. WHERE the HTTP check produced a status code, THE Link_API SHALL include an `httpCode` property
5. WHERE the final URL differs from the original after redirects, THE Link_API SHALL include a `finalUrl` property
6. WHEN the Link_Status is `dead` or `restless`, THE Link_API SHALL perform a Wayback lookup
7. WHERE a Wayback snapshot is found, THE Link_API SHALL include a `snapshot` property with `url` and `timestamp`
8. WHERE an error prevents checking, THE Link_API SHALL include an `error` property with a descriptive message
9. WHEN a URL is invalid or blocked by the SSRF_Guard, THE Link_API SHALL return HTTP 400 with an error message
10. THE Link_API SHALL define its response type in `lib/types.ts` for sharing with client code

### Requirement 7: Display Progressive Graveyard UI

**User Story:** As a user, I want to see link check results appear as they complete, so that I don't wait for slow links to finish.

#### Acceptance Criteria

1. THE Graveyard_UI SHALL display a textarea for markdown input
2. THE Graveyard_UI SHALL provide a button labeled "Summon a cursed README" that loads the Demo_Sample
3. THE Graveyard_UI SHALL provide a button labeled "Raise the Dead" that starts the link checking process
4. WHEN markdown contains more than 150 unique URLs, THE Graveyard_UI SHALL display a message limiting the check
5. WHEN "Raise the Dead" is clicked, THE Graveyard_UI SHALL extract unique URLs and check them via the Link_API
6. WHILE checking URLs, THE Concurrency_Pool SHALL limit parallel API calls to 5
7. WHEN a link check result arrives, THE Graveyard_UI SHALL immediately render that link's Tombstone
8. FOR ALL alive links, THE Tombstone SHALL display "Still Breathing" with subtitle "Link works"
9. FOR ALL dead links with a Wayback snapshot, THE Tombstone SHALL display "Risen" with subtitle "Dead, restored from Wayback Machine"
10. WHERE a risen link is displayed, THE Tombstone SHALL show a zombie hand animation rising from the grave
11. FOR ALL dead links without a Wayback snapshot, THE Tombstone SHALL display "Lost Soul" with subtitle "Dead, no archived copy found"
12. FOR ALL restless links, THE Tombstone SHALL display "Restless Spirit" with subtitle "Could not confirm it is alive", and WHERE a Wayback snapshot exists it SHALL link to it without labelling the link "Risen" (changed during UI review: a restless link is not resurrected by default, see 16)
13. THE Graveyard_UI SHALL display a summary bar with counts for each Link_Status category
14. WHEN link checking completes, THE Result_Panel SHALL display per-link include toggles
15. FOR ALL dead links, THE Result_Panel SHALL enable the include toggle by default
16. FOR ALL restless links, THE Result_Panel SHALL disable the include toggle by default
17. FOR ALL alive and lost links, THE Result_Panel SHALL make the include toggle non-interactive
18. THE Result_Panel SHALL display a diff view comparing original and repaired markdown
19. THE Result_Panel SHALL provide a "Copy" button that copies repaired markdown to clipboard
20. THE Result_Panel SHALL provide a "Download" button that saves repaired markdown
21. WHEN the original markdown has a filename, THE Result_Panel SHALL name the download `<original-name>.resurrected.md`
22. WHEN the original markdown has no filename, THE Result_Panel SHALL name the download `README.resurrected.md`
23. WHEN an individual link check fails with an error, THE Tombstone SHALL display the error
24. WHEN an individual link check fails, THE Graveyard_UI SHALL continue checking remaining links
25. THE Graveyard_UI SHALL provide a responsive layout for mobile devices
26. WHEN the user's system preference is `prefers-reduced-motion: reduce`, THE Graveyard_UI SHALL disable non-essential animations

### Requirement 8: Provide Demo Sample Content

**User Story:** As a new user, I want to load a pre-built example with known dead and alive links, so that I can see how the tool works immediately.

#### Acceptance Criteria

1. THE Demo_Sample SHALL contain a short markdown document styled as an abandoned project README
2. THE Demo_Sample SHALL include the URL `https://github.com/` as an alive link
3. THE Demo_Sample SHALL include the URL `https://developer.mozilla.org/` as an alive link
4. THE Demo_Sample SHALL include the URL `https://david-dm.org/expressjs/express` as a dead link with a 2021 Wayback snapshot
5. THE Demo_Sample SHALL include the URL `https://gemnasium.com/` as a dead link with a 2018 Wayback snapshot
6. THE Demo_Sample SHALL include the URL `https://bitbucket.org/pypy/pypy` as a dead link with a 2020 Wayback snapshot
7. THE Demo_Sample SHALL include the URL `https://www.ohloh.net/` as a dead link with a 2014 Wayback snapshot
8. THE Demo_Sample SHALL include the URL `http://www.geocities.com/SiliconValley/` as a restless link with a 1999 Wayback snapshot
9. THE Demo_Sample SHALL include the URL `https://www.google.com/reader/` as a dead link with no 200-status Wayback snapshot
10. THE Demo_Sample SHALL include at least one URL inside a fenced code block to demonstrate code exclusion

### Requirement 9: Property-Based Testing for Link Extraction

**User Story:** As a developer, I want extraction to work correctly for arbitrary markdown structure, so that edge cases don't break the tool.

#### Acceptance Criteria

1. FOR ALL markdown input, WHEN no replacements are provided, THE Markdown_Rewriter SHALL return the input unchanged
2. FOR ALL extracted links and their source offsets, THE Link_Extractor SHALL satisfy `markdown.slice(start, end) === url`
3. FOR ALL markdown and replacement maps, text outside replaced offset ranges SHALL equal the original text
4. FOR ALL markdown and replacement maps, extracting from rewritten markdown SHALL yield the original URL list with mapped URLs substituted
5. FOR ALL markdown with Wayback URLs and the same replacement map, applying the map twice SHALL produce identical output
6. FOR ALL URLs placed only inside code blocks or inline code, THE Link_Extractor SHALL extract zero URLs
7. FOR ALL HTTP status codes 100-599 and known error types, the classification function SHALL return exactly one Link_Status

### Requirement 10: Load Markdown from GitHub

_Added after the original spec, on the last day, by Claude Code. It was listed as out of scope; it moved in because judges and users should be able to try their own repository without copying files._

**User Story:** As a maintainer, I want to type my repository's URL instead of pasting the README, so that I can check it in one step.

#### Acceptance Criteria

1. WHEN the user enters `owner/repo` on github.com (with or without scheme, `www.`, `.git`, a trailing slash or a fragment), THE UI SHALL load that repository's README through the GitHub REST API
2. WHEN the URL is a `tree/<ref>` URL, THE UI SHALL load the README of that ref
3. WHEN the URL is a `blob` URL or a `raw.githubusercontent.com` URL, THE UI SHALL load that file and use its file name for the download
4. THE GitHub fetch SHALL run in the browser, not on the server, so it adds no server-side request surface
5. WHEN the input is not a GitHub URL, the repository has no README, or GitHub rate-limits the request, THE UI SHALL show a plain-language message and leave the textarea unchanged

### Requirement 11: Day and Night Faces

_Added after the original spec, on the last day, by Claude Code, for presentation._

**User Story:** As a visitor, I want the app to start as an ordinary, trustworthy link checker and reveal the graveyard when I turn off the lights, so that the spooky theme is a surprise rather than a barrier.

#### Acceptance Criteria

1. THE UI SHALL render a "day" face (plain labels: OK, Fixed, Broken, Unverified, Error) and a "night" face (Still Breathing, Risen, Lost Soul, Restless Spirit, Unmarked Grave) over the same data and behaviour
2. A visible toggle SHALL switch faces, expose its state with `aria-pressed`, and remember the choice in localStorage; `?night` in the URL SHALL open the night face
3. THE chosen face SHALL be applied before first paint (no flash of the other face on reload)
4. Copy for the face that is not shown SHALL be hidden from assistive technology
5. WHERE the user prefers reduced motion, THE toggle SHALL switch instantly, without the lightning flash, and the night flashlight SHALL be static

## Out of Scope

The following features are explicitly excluded from this specification and may be addressed in future work:

- User accounts and authentication
- Database persistence of check results or history
- AI or LLM-based content analysis
- Soft-404 detection (pages returning HTTP 200 with "not found" content)
- Recursive crawling of websites or sitemaps
- Archiving live pages to the Wayback Machine via Save Page Now API
- ~~GitHub repository URL input~~ (moved into scope as Requirement 10)
- Audio alerts or sound effects
- Command-line interface (CLI) version
- Browser extension
- Batch file upload
- Custom archival service configuration beyond Wayback Machine
- Link shortener expansion
- Historical trend analysis of link rot
- Scheduled or automated link checking
- Notifications or alerting
