# How Kiro was used to build Link Necromancer

## Summary for judges

- **Spec-driven from the first line.** Kiro CLI's spec mode turned a one-page brief into 9 EARS
  requirements, a design with 8 (now 9) correctness properties and a 17-task wave graph.
  Kiro's task orchestrator then built the core (extractor, offset rewriter, classifier) with sub-agents.
- **Steering carried the hard rule.** "Never rewrite markdown with `String.replace`" in
  `tech.md` became, without prompting, an offset-based design and its own property (No Double Wrap).
- **Two hooks ran for real during the build** (README API sync; type-check + tests on Stop),
  with session ids and timestamps below.
- **Property-based tests from the spec found a real bug** in the first extractor (links with a
  title were silently skipped), shrunk to a one-line counterexample you can replay.
- **Honest about the gap:** Kiro's monthly limit hit during task 3.3, and the credit form had
  closed. The spec was complete enough that Claude Code finished tasks 3.3-17 from it without
  redesigning anything; later additions were written back into the spec as requirements 10-11.

| Kiro feature | how we used it | where to look |
|---|---|---|
| Spec mode (requirements-first) | brief → EARS requirements → design with correctness properties → task graph | `.kiro/specs/link-necromancer/` |
| Task orchestrator + sub-agents | executed tasks 1, 2.1-2.5, 3.1, 3.2, 4.1 in dependency waves | `tasks.md`, `tasks.meta.json` |
| Steering (always + fileMatch) | product scope, tech rules, layout, UI rules scoped to `*.tsx,*.css` | `.kiro/steering/` |
| Agent hooks | `PostFileSave` README sync (fired), `Stop` verify gate (fired 3×), UI copy check (never fired) | `.kiro/hooks/` |
| Kiro CLI headless (V3) | scripted, logged runs with `--trust-tools=fs_read,fs_write` only | below |
| Property-based testing | every design property is a fast-check test | `tests/*.property.test.ts` |

Everything here is what actually happened. Session ids and timestamps come from Kiro's local
session store (`~/.kiro/sessions/`) and from the git history of this repo.

## Who did what (short version)

| part | done by |
|---|---|
| Idea, scope, final calls | the developer |
| Steering docs, spec brief, hook definitions, repo setup | drafted with Claude Code (the developer's terminal assistant), then used by Kiro on every run |
| `requirements.md`, `design.md`, `tasks.md` (9 requirements, 8 correctness properties, 17 tasks + dependency graph) | **Kiro spec mode** |
| Tasks 1, 2.1-2.5, 3.1, 3.2, 4.1: shared types, link extractor, offset-based rewriter, status classifier and their unit + property tests | **Kiro task orchestrator** (sub-agents per task) |
| README `## API` section | **Kiro hook** (`readme-api-sync`) |
| Type-check + test gate at the end of every Kiro session | **Kiro hook** (`verify-on-stop`) |
| Tasks 3.3-17 (remaining property tests, SSRF guard, checker, Wayback, API, UI, deploy) | Claude Code, following Kiro's spec and steering, after the Kiro monthly usage limit was reached |
| Last-day additions: GitHub URL input, day/night faces, graveyard census (requirements 10-11, tasks 18-20) | Claude Code; written into the spec and steering (`spooky-ui.md`, "Day face") alongside the code |

The honest headline: **Kiro designed the whole project and wrote its core; the spec it wrote
was good enough that a different agent could finish the build from it without redesigning
anything.** That is the part of spec-driven development we found most valuable.

## Kiro surface: Kiro CLI 3.8 (V3 harness), headless

The build was driven from **Kiro CLI** (`kiro-cli chat --v3 --no-interactive`), not the IDE.
Each step was one headless run, scripted so it could be repeated and logged:

```bash
kiro-cli chat --v3 --no-interactive --mode spec \
  --model claude-sonnet-4.5 \
  --trust-tools=fs_read,fs_write \
  "<task prompt>"
```

**Least privilege on purpose.** Kiro was trusted with file read and write only, never with
the shell. Every command (`npm install`, `vitest`, `tsc`, `next build`) ran outside Kiro, and
failures were pasted back into the next Kiro run as the prompt. Kiro did the writing; anything
that executes code had a gate in front of it.

## Steering docs (`.kiro/steering/`)

Written before any code, so every Kiro run started from the same context:

| file | inclusion | what it pins down |
|---|---|---|
| `product.md` | always | one-liner, MVP flow, the four link states, explicit non-goals |
| `tech.md` | always | Next.js App Router on the Node runtime only, no API keys, `lib/` stays framework-free with injectable `fetch`, **never rewrite markdown with `String.replace`**, SSRF rules, Wayback API order |
| `structure.md` | always | folder layout and file responsibilities |
| `spooky-ui.md` | `fileMatch` on `**/*.{tsx,css}` | palette tokens, motion rules, `prefers-reduced-motion`, spooky label + plain meaning table |

The rule that mattered most was one line in `tech.md`: don't use `String.replace`. A Wayback
URL contains the original URL, so naive replacement wraps links twice. Kiro carried that
constraint into the design ("offset-based rewriting") and into its own correctness property
(Property 5, No Double Wrap) without being reminded.

## Spec-driven development (`.kiro/specs/link-necromancer/`)

One headless run in **spec mode** (requirements-first workflow) turned a one-page brief
(`docs/kiro-spec-brief.md`) into three documents:

- **requirements.md**: 9 requirements in EARS notation with numbered acceptance criteria.
- **design.md**: three layers (pure computation / I/O with injected dependencies /
  presentation), TypeScript signatures for every `lib/` function, error handling, and a
  **Correctness Properties** section of "for any ..." statements.
- **tasks.md**: 17 tasks with sub-tasks, each tagged with the requirements it satisfies,
  ordered as a thin vertical slice (deployable at task 14, polish last), plus a dependency
  graph of parallel "waves".

When asked to execute tasks, Kiro switched into its **Task Execution Orchestrator**: it read
the wave graph, dispatched each task to a sub-agent, and ticked the checkboxes as tasks
finished (`tasks.meta.json` keeps the execution history).

**Compared with vibe coding:** every later prompt could point at something stable ("execute
tasks 5-7", "requirement 4.15") instead of re-explaining the feature. When Kiro ran out of
credits, the hand-off to another agent was simply "continue from task 3.3 of this spec".

**The spec was changed twice, in the spec, not just in code** (both changes are marked in
place):
1. Property 9 and task 2.6 were added (see below).
2. Requirement 6.9 said restless links with an archived copy should be labelled "Risen", but
   requirement 6.16 leaves them un-selected by default, so the label promised a resurrection
   that wouldn't happen. Requirement 6.12 now keeps them as "Restless Spirit" with a link to
   the archive.

## Property-based testing

The design's correctness properties are implemented with **fast-check** (100+ runs each):
identity, exact offsets, only-links-change, round trip, no double wrap, code is inert,
classification is total, dedup preserves order, every link is found. 202 tests in total.

What PBT caught:
- **Property 6 (Code Is Inert)** failed on its first run with the shrunk counterexample
  ``Here is some code: `[` ](http://a.aa)` in the text.`` The generator had put a backtick
  inside inline code, which closes the code span early, so the input was not really "all
  code". The property was right and the generator was wrong.
- **Property 9 (Every Link Is Found) found a real bug in Kiro's extractor.** Review noticed
  that Properties 2 and 6 only checked links that *were* returned, so a link that was silently
  dropped could never fail them. Property 9 builds markdown from known link fragments and
  requires the extractor to return exactly those URLs. Against Kiro's original extractor it
  failed after **1 run** with ``[a](http://a.com "a")`` (shrunk 12 times): links with a
  title, and URLs containing parentheses, were skipped (a rerun can just as well shrink to
  ``![a](http://a.com/Foo_(a))``). The extractor now locates the URL after `](` instead of
  searching from the end of the node. To replay it:
  `git show 4bf90e9:lib/extract.ts > lib/extract.ts && npx vitest run tests/extract.completeness.property.test.ts; git checkout lib/extract.ts`
- Property 9 also taught us something about GFM: a bare URL ending in `_`, `.`, `!` and
  similar punctuation is trimmed by the GFM autolink rules (`http://a.com/_` links to
  `http://a.com/`). That is how GitHub renders it too, so the generator was narrowed rather
  than the extractor changed.

## Agent hooks (`.kiro/hooks/`)

| hook | trigger | action | evidence it ran |
|---|---|---|---|
| Keep README API docs in sync | `PostFileSave` on `app/api/**` or `lib/types.ts` | ask agent: rewrite only the README `## API` section | fired at 07:07:48 UTC in session `sess_ff76d378` the moment Kiro created `lib/types.ts`, and wrote the `## API` section of README.md in a sub-execution |
| Verify types and tests when the agent stops | `Stop` | run `tsc --noEmit` and `vitest run` | ran automatically at the end of 3 Kiro task sessions (08:10, 08:13, 08:20 UTC) |
| Spooky copy and accessibility check | `PostFileSave` on `components/**/*.tsx` | ask agent: check labels, colour-only state, accessible names, reduced motion | **never fired**: the UI was built after Kiro's credits ran out, outside Kiro. The same checklist was applied by hand |

## Model choice and friction

- With `--model auto`, two headless runs spent all their turns re-reading files and ended
  without writing anything. Pinning `--model claude-sonnet-4.5` fixed it.
- Sonnet 4.5 was briefly throttled ("high traffic"); the run script resumes the same session
  by id after a back-off.
- The account hit its **monthly Kiro usage limit** during task 3.3. The extra-credits request
  form linked from the hackathon resources had already closed, so the remaining tasks were
  implemented with Claude Code against Kiro's spec and steering docs.

## Not used

- MCP servers and Kiro Powers were not used in this project.
