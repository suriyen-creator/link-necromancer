# Submission drafts (Devpost, video, social)

## Devpost

**Name:** Link Necromancer
**Tagline:** Your README is a graveyard. Raise the dead.
**Category:** Resurrection
**Live app:** https://link-necromancer.vercel.app
**Repo:** https://github.com/suriyen-creator/link-necromancer
**Built with:** kiro, next.js, react, typescript, tailwindcss, vercel, remark, fast-check, vitest, wayback-machine
**Gallery images:** docs/images/hero.png, docs/images/graveyard.png, docs/images/ritual.png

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
  **Lost Soul** (dead, nothing archived), **Restless Spirit** (we could not confirm it is alive:
  blocked, rate-limited, or redirected to another site's homepage).
- You choose which links to resurrect, review a diff, then copy or download the repaired markdown.

### How we built it
Next.js 16 (App Router, Node runtime) + TypeScript + Tailwind 4, deployed on Vercel.
Markdown is parsed with remark/remark-gfm and rewritten by exact source offsets (never by
string replacement, because a Wayback URL contains the original URL). Link checks follow
redirects manually with an SSRF guard on every hop. Wayback lookups use the Availability API
with a CDX fallback. Built with Kiro CLI: steering docs, a requirements-first spec,
agent hooks, and property-based tests (see the Kiro write-up).

### How Kiro was used
Kiro CLI in spec mode turned a one-page brief into EARS requirements, a design with 8
correctness properties, and a 17-task dependency graph. Kiro's task orchestrator then built
the core (types, link extractor, offset-based rewriter, status classifier and their tests)
with sub-agents. Steering docs kept every run on the same rules ("never rewrite markdown with
String.replace" became its own correctness property), and two agent hooks ran during the
build: one kept the README API section in sync, one type-checked and tested at the end of
every session. Kiro's monthly usage limit was reached during task 3.3, and the credit request
form had already closed, so the rest of the tasks were finished with Claude Code against
Kiro's spec. Full, honest write-up: docs/KIRO_WRITEUP.md.

### Challenges
- **Rewriting without breaking anything.** A Wayback URL contains the original URL, so
  find-and-replace wraps links twice. Rewrites are spliced in by exact parser offsets instead.
- **A link checker is an SSRF machine.** Every URL is resolved and must be public unicast,
  and redirects are followed by hand so each hop is checked again.
- **The web lies about being alive.** Some sites block bots (403/429) and some redirect dead
  pages to their new owner's homepage with a 200. Both are "Restless", never silently
  "alive" or "dead".
- **Running out of Kiro credits mid-build**, then finishing from the spec alone.

### Accomplishments
- Property-based tests found a real bug: links with a title (`[a](url "title")`) were
  silently skipped by the first extractor, and so were URLs with parentheses. The property
  that caught it (Every Link Is Found) fails after one run and shrinks to a one-line
  counterexample.
- Tested on a real deprecated project's README (request/request): 63 links checked in under
  10 seconds on the live site.
- 193 unit and property tests; reduced motion, keyboard and screen-reader friendly.

### What's next
GitHub repo input, a CLI and GitHub Action that open a PR with repaired links, and
"Save Page Now" to archive living links before they die.

## Video script (≤ 3:00, English voice-over, ~400 words)

Record at 1280×800 or larger. No music, or only sound you made yourself.

| time | on screen | voice-over |
|---|---|---|
| 0:00–0:15 | an old README on GitHub with badges (e.g. github.com/request/request) | "Every long-lived project's README slowly turns into a graveyard. Badges for services that shut down. Repos on hosts that deleted them. Homepages whose domains expired." |
| 0:15–0:25 | link-necromancer.vercel.app hero | "Link Necromancer finds the dead links in any markdown file and raises them from the Internet Archive's Wayback Machine." |
| 0:25–1:10 | click **Summon a cursed README**, then **Raise the Dead**; graves rise one by one; point at each state | "Every link is checked from the server, five at a time. *Still Breathing*: the link works. *Risen*: it's dead, but there's an archived copy. david-dm.org refuses connections, Bitbucket deleted its Mercurial repos, but here is the page from 2020. *Lost Soul*: dead with nothing archived, like Google Reader. And *Restless Spirit*: GeoCities now redirects to Yahoo's homepage. The server says 200, but the page is gone, so it's flagged instead of being called alive." |
| 1:10–1:35 | click **Archived 2020 ↗** (Wayback page opens), come back; in **The Ritual** untick/tick a box, scroll the diff, click **Download** | "You choose what to resurrect. Dead links are picked for you, restless ones are your call. Review the diff and download the repaired README. Only the links change; every other byte stays exactly the same." |
| 1:35–1:50 | paste the request/request README, Raise the Dead, summary bar fills | "It works on real files too: sixty-three links in about ten seconds." |
| 1:50–2:40 | editor: `.kiro/steering/tech.md` → `.kiro/specs/.../requirements.md` (EARS) → `design.md` Correctness Properties → `tasks.md` wave graph → `.kiro/hooks/` → terminal running the PBT replay (see KIRO_WRITEUP) showing *Property failed after 1 tests* | "I built it with Kiro CLI. Steering docs set the rules, like 'never rewrite markdown with string replace', because a Wayback URL contains the original. Spec mode turned a one-page brief into EARS requirements, a design with correctness properties, and a task graph that Kiro's orchestrator ran with sub-agents. Hooks kept the API docs in sync and ran the type-checker and tests whenever an agent stopped. And property-based testing earned its keep: one property, every link is found, failed on its first run and caught the extractor silently skipping links with titles. When my Kiro credits ran out mid-build, the spec was complete enough to finish the remaining tasks from it." |
| 2:40–3:00 | GitHub repo page (About shows MIT), then the live URL | "Link Necromancer. Open source under MIT. Paste your README and raise your dead." |

## Social Blitz post (must start with the hashtag)

> #KiroweenHackathon26 I built Link Necromancer with Kiro CLI: paste a README, it finds dead
> links and raises them from the Wayback Machine. My favourite Kiro thing: spec mode turned a
> one-page brief into EARS requirements, a design with correctness properties, and a task
> graph, and property-based tests caught a bug on the first run. 🪦🧟
> https://github.com/suriyen-creator/link-necromancer
