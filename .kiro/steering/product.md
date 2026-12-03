---
inclusion: always
---

# Product: Link Necromancer

## One-liner
Paste a README or any markdown doc. Link Necromancer finds every link that has died
(link rot) and raises it from the dead with a Wayback Machine snapshot, then gives you
back the repaired markdown.

## Hackathon context
- Built for **Kiroween 2026**, category **Resurrection** ("bring dead technology back to life").
  Our angle: the dead web. Dead links are tiny graves scattered through every project's docs.
- Hard deadline: Fri Dec 4 2026, 14:00 PT. Scope is deliberately small. Prefer finished and
  polished over ambitious and broken.
- Judges must be able to use the deployed app with **no login and no API keys**.

## Who it is for
Open-source maintainers and developers whose READMEs, docs sites and blog posts are full
of links to projects, badges and pages that no longer exist.

## Core flow (MVP)
1. User pastes markdown (or clicks **"Summon a cursed README"** to load the demo sample).
2. User clicks **"Raise the Dead"**.
3. App extracts every http(s) link (inline, reference-style, autolinks, bare URLs; never
   from code blocks or inline code) and de-duplicates them.
4. Each unique URL is checked server-side and classified:
   - **alive**: final response 2xx/3xx
   - **dead**: 404, 410, 5xx, DNS failure, connection refused, TLS error, timeout
   - **restless**: 401, 403, 429, or other answers that suggest bot-blocking, not death
5. Dead and restless links are looked up in the Wayback Machine.
6. Results appear progressively as a **graveyard**:
   - alive: "Still Breathing"
   - dead or restless with a snapshot: "Risen" (zombie hand rises from the grave)
   - dead with no snapshot: "Lost Soul" (RIP tombstone with an epitaph)
   - restless with no snapshot: "Restless Spirit" (left untouched, with a warning)
7. User reviews per-link toggles (dead links on by default, restless off by default), then
   gets the repaired markdown with a diff view, **Copy** and **Download**.

## Non-goals (do not build unless the spec says so)
- Accounts, databases, saved history, payments
- AI/LLM features
- Soft-404 detection (pages that return 200 but say "not found")
- Crawling whole websites
- Archiving live pages to the Wayback Machine (Save Page Now)

## Voice
Playfully spooky, never at the cost of clarity. Every spooky label has a plain-language
meaning visible nearby (tooltip, subtitle or legend). Errors are honest about what failed.
