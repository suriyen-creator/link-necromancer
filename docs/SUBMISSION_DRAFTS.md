# Submission drafts (Devpost, video, blog, social)

## Devpost

**Name:** Link Necromancer
**Tagline:** Your README is a graveyard. Raise the dead.
**Category:** Resurrection
**Bonus prizes to tick:** Bonus Blog Prize (after publishing docs/BLOG_POST.md), Social Blitz (after posting), Best Demo (automatic). Ghost of Kiroween Past only if you registered for Kiroween 2025.
**Live app:** https://link-necromancer.vercel.app
**Repo:** https://github.com/suriyen-creator/link-necromancer
**Built with:** kiro, next.js, react, typescript, tailwindcss, vercel, remark, fast-check, vitest, wayback-machine, github-api
**Gallery images (in this order):** docs/images/day.png, docs/images/night.png, docs/images/graveyard.png, docs/images/ritual.png, docs/images/day-results.png

### Summary for judges
Link Necromancer finds the dead links in any README and raises them from the Internet
Archive's Wayback Machine, then hands back the repaired markdown with a diff.
We ran 31 real READMEs through it: **of 46 dead links, 43 (93%) still existed in the archive.**
Try it on your own repo: open the app, type `github.com/<you>/<repo>`, press **Check links**,
then **turn off the lights** (bottom right).
Kiro CLI wrote the spec (EARS requirements, 9 correctness properties, a 17-task wave graph),
built the core with its task orchestrator, and ran two hooks; property tests from the spec
caught a real bug. Kiro's credits ran out mid-build, and the rest was finished from Kiro's spec
(full honest account in docs/KIRO_WRITEUP.md).

### Inspiration
Every long-lived project's README is a slow-motion graveyard: dependency badges for services
that shut down, links to Bitbucket repos that were deleted, homepages whose domains expired.
Most of what those links pointed to still exists, buried in the Wayback Machine.
Link Necromancer digs it back up.

### What it does
- Paste any markdown file, drop a `.md`, or type a GitHub URL (repo, branch, or any `.md` file).
  **Summon a cursed README** loads a demo.
- Every http(s) link is extracted (inline, reference, autolink, bare URL; never from code).
- Each link is checked server-side and sorted into a graveyard:
  **Still Breathing** (works), **Risen** (dead, restored from the Wayback Machine),
  **Lost Soul** (dead, nothing archived), **Restless Spirit** (we could not confirm it is alive:
  blocked, rate-limited, or redirected to another site's homepage).
- You choose which links to resurrect, review a diff, then copy or download the repaired markdown.
- **Two faces.** It opens as *LinkLint*, a polite corporate link checker whose headline
  glitches now and then. Turn off the lights and a lightning flash reveals the graveyard:
  tombstones, zombie hands, and a flashlight that finds the names of dead websites written in
  the dark. Same data, same behaviour; the spooky face never hides information.

### How we built it
Next.js 16 (App Router, Node runtime) + TypeScript + Tailwind 4, deployed on Vercel.
Markdown is parsed with remark/remark-gfm and rewritten by exact source offsets (never by
string replacement, because a Wayback URL contains the original URL). Link checks follow
redirects manually with an SSRF guard on every hop. Wayback lookups use the Availability API
with a CDX fallback. GitHub READMEs are fetched by the browser, so the server never fetches
user-chosen files. Built with Kiro CLI: steering docs, a requirements-first spec, agent hooks,
and property-based tests (see the Kiro write-up).

### How Kiro was used
Kiro CLI in spec mode turned a one-page brief into EARS requirements, a design with 8
correctness properties, and a 17-task dependency graph. Kiro's task orchestrator then built
the core (types, link extractor, offset-based rewriter, status classifier and their tests)
with sub-agents. Steering docs kept every run on the same rules ("never rewrite markdown with
String.replace" became its own correctness property), and two agent hooks ran during the
build: one kept the README API section in sync, one type-checked and tested at the end of
every session. Kiro's monthly usage limit was reached during task 3.3, and the credit request
form had already closed, so the rest of the tasks were finished with Claude Code against
Kiro's spec; later features were written back into the spec as requirements 10-11.
Full, honest write-up: docs/KIRO_WRITEUP.md.

### Challenges
- **Rewriting without breaking anything.** A Wayback URL contains the original URL, so
  find-and-replace wraps links twice. Rewrites are spliced in by exact parser offsets instead.
- **A link checker is an SSRF machine.** Every URL is resolved and must be public unicast,
  and redirects are followed by hand so each hop is checked again.
- **The web lies about being alive.** Some sites block bots (403/429) and some redirect dead
  pages to their new owner's homepage with a 200. Both are "Restless", never silently
  "alive" or "dead".
- **Measuring honestly.** Our first census ran from a laptop on a congested connection and
  "found" that all of Bootstrap's links were dead (DNS failures). We reran it through the
  deployed app and published the method, the raw data and the caveats.
- **Running out of Kiro credits mid-build**, then finishing from the spec alone.

### Accomplishments
- Census of 31 real READMEs: 43 of 46 dead links raised (93%); 1 in 7 links dead in an archived
  "awesome" list. Method and raw data: docs/CENSUS.md.
- Property-based tests found a real bug: links with a title (`[a](url "title")`) were
  silently skipped by the first extractor, and so were URLs with parentheses.
- 63 links of a real deprecated project's README checked in about 10 seconds on the live site.
- 202 unit and property tests; reduced motion, keyboard and screen-reader friendly in both faces.

### What's next
A CLI and GitHub Action that open a PR with repaired links, and "Save Page Now" to archive
living links before they die.

## Video script (≤ 3:00, English voice-over, ~420 words)

Record at 1280×800 or larger. No music, or only sound you made yourself.
Before recording: open the app in a fresh/incognito window so it starts in the day face.

| time | on screen | voice-over |
|---|---|---|
| 0:00–0:15 | an old README on GitHub with badges (github.com/request/request), scroll | "Every long-lived README slowly turns into a graveyard. We checked thirty-one real ones: forty-six dead links. But forty-three of them still exist, in the Internet Archive." |
| 0:15–0:30 | the app in **day** face; hover the headline (it may glitch) | "This is LinkLint. A perfectly normal link checker. Paste a README, or just type a GitHub repo." |
| 0:30–0:50 | type `github.com/request/request` → **Fetch README** → **Check links**; results fill in | "Every link is checked from the server. Most are OK. Some are broken, and some are… fixed?" |
| 0:50–1:00 | point at the italic line "4 of these links did not stay dead…" then click **🌙 Turn off the lights**; lightning | "Let's turn off the lights." |
| 1:00–1:40 | night face: move the cursor so the flashlight reveals epitaphs; scroll the graveyard; **Summon a cursed README** → **Raise the Dead**; point at each state | "Welcome to the graveyard. *Still Breathing*: the link works. *Risen*: dead, but there's an archived copy; david-dm.org refuses connections, Bitbucket deleted its Mercurial repos, but here's the page from 2020. *Lost Soul*: dead with nothing archived. And *Restless Spirit*: GeoCities now redirects to Yahoo's homepage. The server says 200, but the page is gone, so we flag it instead of calling it alive." |
| 1:40–2:00 | click **Archived 2020 ↗** (Wayback opens), back; in **The Ritual** untick/tick a box, scroll the diff, click **Download** | "You choose what to resurrect. Review the diff, download the repaired README. Only the links change; every other byte stays the same." |
| 2:00–2:45 | `.kiro/steering/tech.md` → `requirements.md` (EARS) → `design.md` Correctness Properties → `tasks.md` wave graph → `.kiro/hooks/` → terminal running the PBT replay showing *Property failed after 1 tests* | "I built it with Kiro CLI. Steering set the rules, like never rewrite markdown with string replace. Spec mode turned a one-page brief into EARS requirements, correctness properties and a task graph that Kiro's orchestrator ran with sub-agents. Hooks kept the docs in sync and ran the tests whenever an agent stopped. And a property from the spec, every link is found, failed on its first run and caught the extractor silently skipping links with titles. When my Kiro credits ran out mid-build, the spec was complete enough to finish from." |
| 2:45–3:00 | turn the lights back on; GitHub repo page (About shows MIT); live URL | "Link Necromancer. Open source, MIT. Paste your README, and raise your dead." |

## Blog post
Draft: docs/BLOG_POST.md (dev.to or Medium; must say it was written for Kiroween 2026).

## Social Blitz post (must start with the hashtag)

> #KiroweenHackathon26 I built Link Necromancer with Kiro CLI. It looks like a boring link
> checker until you turn off the lights 🌙 Then it digs dead links out of the Wayback Machine:
> 43 of 46 dead links in 31 real READMEs came back. My favourite Kiro thing: spec mode turned a
> one-page brief into requirements, correctness properties and a task graph, and a property
> test caught a bug on the first run. 🪦🧟 https://link-necromancer.vercel.app
