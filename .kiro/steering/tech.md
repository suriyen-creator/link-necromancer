---
inclusion: always
---

# Tech stack and rules

## Stack
- **Next.js (latest stable, App Router)** + **React** + **TypeScript (`strict: true`)**
- **Tailwind CSS** for styling. Custom CSS (keyframes, SVG filters) is allowed in `app/globals.css`.
- **unified / remark-parse / remark-gfm** for markdown parsing (positions are required)
- **Vitest** for tests, **fast-check** for property-based tests
- Package manager: **npm**. Node.js 22+.
- Deploy target: **Vercel** (zero config; Git push deploys).

## Hard rules
- Route handlers run on the default **Node.js runtime**. Never add `export const runtime = 'edge'`.
- No API keys, no paid services, no database. The only external services are the target
  links themselves and the public Wayback Machine APIs.
- `lib/` is pure TypeScript with **no React and no Next.js imports**, so the same code can
  back a CLI later. Network access in `lib/` goes through functions that accept an injectable
  `fetch` so tests never hit the real network.
- Tests never make real network calls.
- Never rewrite markdown with `String.replace` / `replaceAll` on URLs. Rewrite by source
  offsets from the parser. (A Wayback URL contains the original URL, so string replacement
  double-wraps links.)

## Link checking
- Only `http:` and `https:` URLs. Skip `mailto:`, relative paths, `#anchors`.
- **SSRF guard** before every request *and every redirect hop*: resolve the hostname and
  reject loopback, private (10/8, 172.16/12, 192.168/16), link-local (169.254/16, fe80::/10),
  unique-local (fc00::/7), CGNAT (100.64/10), `0.0.0.0/8`, multicast, and `localhost` names.
- Follow redirects manually (`redirect: 'manual'`), max 5 hops.
- Try `HEAD` first; if it returns 405/501 or fails oddly, retry once with `GET` and abort the
  body as soon as headers arrive.
- Timeout: 8 s per URL (AbortController). Max URL length 2048.
- Send a descriptive User-Agent such as `LinkNecromancer/1.0 (+<repo url>)`.

## Wayback Machine
- First: `https://archive.org/wayback/available?url=<encoded>` and accept the
  `archived_snapshots.closest` result only when `status === "200"`.
- Fallback: `https://web.archive.org/cdx/search/cdx?url=<encoded>&output=json&filter=statuscode:200&fl=timestamp,original&limit=-1`
  (last 200-status capture).
- Always emit `https://web.archive.org/web/<timestamp>/<original-url>` (normalize `http://` to `https://`).
- Cache lookups in a module-level `Map` for the lifetime of the function instance.

## Commands
- `npm run dev`: local dev server
- `npm run build`: production build (must pass before every commit that touches app code)
- `npm test`: `vitest run`
- `npm run lint`

## Quality bar
- TypeScript errors are bugs. No `any` unless a comment explains why.
- Every exported function in `lib/` has unit tests; extraction and rewriting also have
  property-based tests.
- Keep dependencies minimal; ask before adding anything not listed here.
