# Submission drafts (Devpost, video, social)

## Devpost

**Name:** Link Necromancer
**Tagline:** Your README is a graveyard. Raise the dead.
**Category:** Resurrection

### Inspiration
Every long-lived project's README is a slow-motion graveyard: dependency badges for services
that shut down, links to Bitbucket repos that were deleted, homepages whose domains expired.
The content behind most of those links still exists, buried in the Wayback Machine.
Link Necromancer digs it back up.

### What it does
- Paste any markdown file (or click **Summon a cursed README** for a demo).
- Every http(s) link is extracted (inline, reference, autolink, bare URL; never from code).
- Each link is checked server-side and sorted into a graveyard:
  **Still Breathing** (works), **Risen** (dead, restored from the Wayback Machine),
  **Lost Soul** (dead, nothing archived), **Restless Spirit** (the site blocked our check).
- You choose which links to resurrect, review a diff, then copy or download the repaired markdown.

### How we built it
Next.js 16 (App Router, Node runtime) + TypeScript + Tailwind 4, deployed on Vercel.
Markdown is parsed with remark/remark-gfm and rewritten by exact source offsets (never by
string replacement, because a Wayback URL contains the original URL). Link checks follow
redirects manually with an SSRF guard on every hop. Wayback lookups use the Availability API
with a CDX fallback. Built with Kiro CLI: steering docs, a requirements-first spec,
agent hooks, and property-based tests (see the Kiro write-up).

### Challenges
_TBD_

### Accomplishments
_TBD_

### What's next
GitHub repo input, a CLI and GitHub Action that open a PR with repaired links, and
"Save Page Now" to archive living links before they die.

## Video script (≤ 3:00)

| time | on screen | voice-over |
|---|---|---|
| 0:00–0:15 | an old README full of badges and links | "Every project's README slowly turns into a graveyard. Badges for services that shut down. Repos that were deleted." |
| 0:15–0:25 | title card | "Link Necromancer finds the dead links and raises them from the Wayback Machine." |
| 0:25–1:20 | app: Summon → Raise the Dead; tombstones appear one by one; zombie hand rises | walk through the four states; open one Risen link to show the archived page |
| 1:20–1:40 | toggles, diff, Copy | "Pick which ones to resurrect, review the diff, copy the fixed markdown." |
| 1:40–2:40 | terminal + `.kiro/` folder | steering docs → spec mode output (requirements/design/tasks) → hook firing → PBT counterexample |
| 2:40–3:00 | repo + live URL | "Open source, MIT. Try it on your own README." |

No music with copyright. Use synthesized sound or none.

## Social Blitz post (must start with the hashtag)

> #KiroweenHackathon26 I built Link Necromancer with Kiro CLI: paste a README, it finds dead
> links and raises them from the Wayback Machine. My favourite Kiro thing: spec mode turned a
> one-page brief into EARS requirements, a design with correctness properties, and a task
> graph, and property-based tests caught a bug on the first run. 🪦🧟
> https://github.com/suriyen-creator/link-necromancer
