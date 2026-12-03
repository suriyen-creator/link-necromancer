# Kiro spec brief: Link Necromancer

> How to use: in Kiro, start a new **Spec** session (choose the requirements-first flow),
> name it `link-necromancer`, and paste everything below the line as the prompt.
> Review each phase (requirements -> design -> tasks) before approving the next one.
> Steering files in `.kiro/steering/` already describe the product, stack and UI rules.

---

Build **Link Necromancer**, the MVP described in `.kiro/steering/product.md`, following
`tech.md`, `structure.md` and `spooky-ui.md`.

Write requirements in EARS format. Keep the scope to the MVP below; anything else goes in
an "Out of scope" section. This is a hackathon build with about 10 hours of implementation
time, so the task list must be ordered so the app is deployable early (thin vertical slice
first, polish last).

## Functional requirements to cover

### 1. Link extraction (`lib/extract.ts`)
- Extract http(s) URLs from: inline links `[t](url)`, images `![a](url)`, reference
  definitions `[id]: url`, autolinks `<url>`, and GFM bare URLs.
- Ignore URLs inside fenced code blocks, indented code and inline code.
- Return each occurrence with its exact source offsets `{ url, start, end }`, where
  `markdown.slice(start, end) === url` (the raw URL text, not the whole link node).
- Skip `mailto:`, relative URLs and `#anchors`; report how many were skipped.
- Provide `uniqueUrls(links)` that de-duplicates while preserving first-seen order.

### 2. Rewriting (`lib/rewrite.ts`)
- `rewriteMarkdown(markdown, links, replacements: Map<url, newUrl>)` replaces only the
  occurrences whose URL is in the map, by offset, processing from the end of the string.
- Everything outside replaced ranges is byte-for-byte unchanged.

### 3. Classification and checking (`lib/classify.ts`, `lib/check.ts`, `lib/ssrf.ts`)
- Classify into `alive | dead | restless` exactly as defined in `product.md`.
- SSRF guard, manual redirects (max 5, guard every hop), HEAD then GET fallback, 8 s timeout,
  as defined in `tech.md`. DNS resolver and fetch are injected for testability.

### 4. Wayback lookup (`lib/wayback.ts`)
- Availability API first (accept only `status === "200"`), CDX fallback, https-normalized
  `https://web.archive.org/web/<timestamp>/<url>` output, in-memory cache.

### 5. API (`app/api/link/route.ts`)
- `GET /api/link?url=<encoded>` returns
  `{ url, status, httpCode?, finalUrl?, snapshot?: { url, timestamp }, error? }`.
- Wayback lookup only for `dead` and `restless`.
- Invalid or blocked URLs return HTTP 400 with a clear `error`.
- Response type is shared with the client via `lib/types.ts`.

### 6. UI (`app/page.tsx` + components)
- Textarea input, **Summon a cursed README** button (loads `lib/sample.ts`), **Raise the Dead** button.
- Max 150 unique links per run (show a message if more). Client checks links with a
  concurrency limit of 5 (`lib/pool.ts`) and renders each tombstone as its result arrives.
- Graveyard grid with the four visual states and summary counts (see `spooky-ui.md`).
- Result panel: per-link include toggle (dead on by default, restless off by default,
  alive and lost not toggleable), diff of original vs repaired markdown, Copy and Download
  (`<original-name>.resurrected.md` or `README.resurrected.md`).
- Errors for individual links show on that tombstone and never stop the whole run.
- Mobile layout and `prefers-reduced-motion` support.

### 7. Demo sample (`lib/sample.ts`)
A short, realistic "abandoned project README" using these links. They were verified on
2026-12-03 (the app must still handle them changing):

| URL | observed | Wayback |
|---|---|---|
| `https://github.com/` | alive | n/a |
| `https://developer.mozilla.org/` | alive | n/a |
| `https://david-dm.org/expressjs/express` | dead (connection refused) | snapshot 2021 |
| `https://gemnasium.com/` | dead (timeout) | snapshot 2018 |
| `https://bitbucket.org/pypy/pypy` | dead (404) | snapshot 2020 |
| `https://www.ohloh.net/` | dead (TLS error) | snapshot 2014 |
| `http://www.geocities.com/SiliconValley/` | restless (429 after redirect) | snapshot 1999 |
| `https://www.google.com/reader/` | dead (404) | no 200 snapshot (Lost Soul) |

Include one of the URLs inside a fenced code block too, to show code is ignored.

## Correctness properties (enable property-based testing for these)
Use fast-check with generated markdown made of plain text, inline links, reference
definitions, bare URLs and code blocks.
1. **Identity**: `rewriteMarkdown(md, links, emptyMap) === md`.
2. **Offsets are exact**: for every extracted link, `md.slice(start, end) === url`.
3. **Only links change**: after rewriting, the text outside replaced ranges equals the original.
4. **Round trip**: extracting from the rewritten markdown yields the original URL list with
   mapped URLs substituted, in the same order.
5. **No double wrap**: applying the same Wayback replacement map to already rewritten
   markdown changes nothing more (a Wayback URL is not itself rewritten).
6. **Code is inert**: URLs placed only inside code blocks or inline code are never extracted.
7. **Classification is total**: every HTTP code 100–599 and every known error kind maps to
   exactly one status.

## Out of scope for this spec
Login, database, AI features, soft-404 detection, crawling, Save Page Now, GitHub URL
input, sound, CLI (these may become separate specs later if time allows).
