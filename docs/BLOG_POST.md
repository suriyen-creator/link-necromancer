---
title: "I raised 43 dead links from the grave: building Link Necromancer with Kiro"
published: false
tags: kiro, kiroween, webdev, testing
---

*This post was written as part of the **Kiroween 2026** hackathon.*

Every README dies a little each year. The CI badge points at a service that shut down. The
"security alerts" link goes to a company that was acquired. The Mercurial mirror was on
Bitbucket, which deleted every Mercurial repo in 2020. Nobody notices, because nobody clicks.

For Kiroween's **Resurrection** category I built **[Link Necromancer](https://link-necromancer.vercel.app)**:
paste a README (or type a GitHub repo), it checks every link, finds the dead ones, and raises
them from the Internet Archive's Wayback Machine. You get the repaired markdown back, with a diff.

## How dead are real READMEs?

Before writing this post I ran 31 public READMEs through the live app. I picked them by rule
rather than by hand: 17 well-known JavaScript projects (React, Express, jQuery, Bootstrap, Lodash…),
and the 15 most-starred **archived** repositories on GitHub.

- **46 dead links. 43 of them (93%) still existed in the Wayback Machine.**
- Maintained projects were in decent shape: 11 dead out of 766 links.
- Abandoned link lists were not: in one archived "awesome" list, **1 link in 7 was dead**.
- 91 more links answered `403` or `429` to a server. That's bot protection, not death, and it's
  why the app has a fourth state (more below).

The method, raw data and caveats are in [docs/CENSUS.md](https://github.com/suriyen-creator/link-necromancer/blob/main/docs/CENSUS.md).
One caveat I learned the hard way: my first run from my laptop "found" that every link in
Bootstrap's README was dead. It was my DNS, choking on hundreds of lookups. The published
numbers come from the deployed app.

## Four states, not two

Link checkers usually say *ok* or *broken*. The web is less honest than that:

| | means |
|---|---|
| 💙 **Still Breathing** | the link works |
| 🧟 **Risen** | dead, and an archived copy was found |
| 🪦 **Lost Soul** | dead, nothing archived |
| 🕯️ **Restless Spirit** | we couldn't confirm it's alive |

"Restless" covers the 403s and 429s, and one more case I found while testing: GeoCities.
`geocities.com/SiliconValley/` redirects to `yahoo.com/`, which answers **200 OK**. A naive
checker calls that alive. Link Necromancer notices that a deep link now lands on *another
site's homepage* and flags it. Restless links are never rewritten unless you choose to.

## The bits that were harder than they look

**Rewriting markdown.** A Wayback URL *contains* the original URL:
`https://web.archive.org/web/2020…/https://bitbucket.org/pypy/pypy`. So find-and-replace wraps
links twice the second time you run it. Rewrites are spliced in by the exact source offsets the
markdown parser reports, from the end of the file backwards. Every byte that isn't a link stays
the same.

**A link checker is an SSRF machine.** You're asking a server to fetch arbitrary URLs. Every
hostname is resolved and every address must be public unicast (no `localhost`, no
`169.254.169.254`, no `[::ffff:127.0.0.1]`), and redirects are followed by hand so the check
runs again on every hop.

**GitHub input without a new attack surface.** The "type a repo" box fetches the README
from the browser, via the GitHub API, so the server never fetches a file someone chose.

## How Kiro shaped it

I used **Kiro CLI** in headless mode, and gave it file read/write only, never the shell.

**Steering first.** Before any code, four steering files pinned down the product, the tech
rules, the layout and the UI. The most useful line was one sentence in `tech.md`: *never
rewrite markdown with `String.replace`*. Kiro carried it into the design as "offset-based
rewriting" and wrote its own correctness property for it (*No Double Wrap*) without being asked.

**Spec mode.** One run turned a one-page brief into 9 requirements in EARS notation, a design
with correctness properties ("for any markdown and any replacement map…"), and 17 tasks in
dependency "waves". Then Kiro's task orchestrator ran the first tasks with sub-agents: the
extractor, the offset rewriter, the status classifier and their tests.

**Hooks.** One hook rewrote the README's API section whenever the API types changed. It fired the
moment Kiro created `lib/types.ts`. Another ran the type-checker and the tests every time an
agent stopped.

**Property-based tests found a real bug.** The spec's properties became fast-check tests. Later
I noticed a gap: the properties only checked links the extractor *returned*, so a link it
silently dropped could never fail them. I added a property, *every link is found*, and it failed
on its **first run**, shrinking to:

```markdown
[a](http://a.com "a")
```

Links with a title were skipped, and so were URLs with parentheses (`…/Foo_(bar)`, which are
common in Wikipedia links). That's the kind of bug example-based tests don't find, because you don't think to
write that example.

## The honest part

Halfway through, during task 3.3, I hit Kiro's **monthly usage limit**, and the hackathon's
extra-credit form had already closed. I finished the remaining tasks with another coding agent
(Claude Code), working from Kiro's spec, properties and steering files.

That turned out to be the best argument for spec-driven development I could have made. The
hand-off was one sentence: *continue from task 3.3 of this spec*. Nothing had to be re-explained
or redesigned. Features added on the last day (the GitHub box, the census) were written back into
the spec as new requirements, so it still describes the app.

## One more thing: turn off the lights

The app opens as **LinkLint**, a polite corporate link checker with a blue button and plain
words: OK, Fixed, Broken, Unverified. The headline glitches every so often. The footer asks you
not to turn off the lights.

Turn them off. 🌙

Same data, same behaviour; the spooky face never hides information, and both faces respect
`prefers-reduced-motion`.

- **Try it:** https://link-necromancer.vercel.app (type your own repo)
- **Code (MIT):** https://github.com/suriyen-creator/link-necromancer
- **The full Kiro write-up:** [docs/KIRO_WRITEUP.md](https://github.com/suriyen-creator/link-necromancer/blob/main/docs/KIRO_WRITEUP.md)

*Written for Kiroween 2026. #kiro #kiroween*
