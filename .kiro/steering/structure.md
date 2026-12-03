---
inclusion: always
---

# Project structure

The repository root is the Next.js app root. `.kiro/` must stay at the root and must
never be added to `.gitignore`.

```
.kiro/
  steering/            product, tech, structure, spooky-ui
  specs/               Kiro specs (requirements.md, design.md, tasks.md)
  hooks/               Kiro agent hooks
app/
  layout.tsx           fonts, metadata, global fog background
  page.tsx             single page: input -> graveyard -> repaired markdown
  globals.css          Tailwind + keyframes (fog, rise, flicker)
  api/
    link/route.ts      GET ?url=  -> LinkVerdict JSON (check + Wayback lookup)
components/
  MarkdownInput.tsx    textarea, "Summon a cursed README", "Raise the Dead"
  Graveyard.tsx        grid of Tombstone cards + summary counts
  Tombstone.tsx        one link; visual state by verdict
  ZombieHand.tsx       inline SVG + rise animation
  ResultPanel.tsx      per-link toggles, diff, Copy, Download
lib/
  types.ts             LinkStatus, LinkVerdict, ExtractedLink, Replacement
  extract.ts           extractLinks(markdown) -> ExtractedLink[] (with offsets)
  rewrite.ts           rewriteMarkdown(markdown, links, replacements) -> string
  classify.ts          classifyResponse(httpCode | error) -> LinkStatus
  ssrf.ts              assertPublicUrl(url, resolver)
  check.ts             checkLink(url, deps) -> {status, httpCode, finalUrl}
  wayback.ts           findSnapshot(url, fetch) -> Snapshot | null
  pool.ts              runWithConcurrency(items, limit, worker) (client-side batching)
  sample.ts            the "cursed README" demo markdown
tests/
  *.test.ts            unit tests (Vitest)
  *.property.test.ts   property-based tests (fast-check)
docs/                  hackathon docs (brief, checklist, write-up drafts)
```

## Conventions
- Files: `camelCase.ts` for lib, `PascalCase.tsx` for components.
- Shared types live in `lib/types.ts`; the API response type is imported by both the route
  and the client so they cannot drift.
- Client components declare `'use client'` at the top; everything else is a server
  component by default.
- One responsibility per file. If a file passes ~250 lines, split it.
