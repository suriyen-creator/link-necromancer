# How Kiro was used to build Link Necromancer

> Draft, updated as the build progresses. Everything here is what actually happened;
> session ids and timestamps come from Kiro's local session store.

## Kiro surface: Kiro CLI 3.8 (V3 harness), headless

The whole build was driven from **Kiro CLI** (`kiro-cli chat --v3 --no-interactive`) rather
than the IDE. Each step of the plan was one headless run, scripted so that it could be
repeated and logged:

```bash
kiro-cli chat --v3 --no-interactive --mode spec \
  --model claude-sonnet-4.5 \
  --trust-tools=fs_read,fs_write \
  "<task prompt>"
```

**Least-privilege on purpose.** Kiro was trusted with file read/write only, never with shell.
Every command (`npm install`, `vitest`, `tsc`, `next build`) was run by the human, and the
failures were pasted back into the next Kiro run as the prompt. This kept a human gate on
anything that executes code while Kiro did the writing.

## Steering docs (`.kiro/steering/`)

Written before any code, so every Kiro run started with the same context:

| file | inclusion | what it pins down |
|---|---|---|
| `product.md` | always | one-liner, MVP flow, the four link states, explicit non-goals |
| `tech.md` | always | Next.js App Router on Node runtime only, no API keys, `lib/` must be framework-free with injectable `fetch`, **never rewrite markdown with `String.replace`**, SSRF rules, Wayback API order |
| `structure.md` | always | folder layout and file responsibilities |
| `spooky-ui.md` | `fileMatch` on `**/*.{tsx,css}` | palette tokens, motion rules, `prefers-reduced-motion`, spooky label + plain meaning table |

The rule that made the biggest difference was the one-liner in `tech.md` about not using
`String.replace`: a Wayback URL contains the original URL, so naive replacement double-wraps
links. Kiro carried that constraint into the design ("offset-based rewriting") and into a
dedicated correctness property (Property 5, No Double Wrap) without being reminded.

## Spec-driven development (`.kiro/specs/link-necromancer/`)

One headless run in **spec mode** (`--mode spec`, requirements-first workflow) produced all
three documents from a one-page brief (`docs/kiro-spec-brief.md`):

- **requirements.md**: 9 requirements in EARS notation with numbered acceptance criteria
  (link extraction, rewriting, classification, SSRF-guarded checking, Wayback lookup, API,
  progressive graveyard UI, demo sample, correctness properties).
- **design.md**: three layers (pure computation / I/O with injected deps / presentation),
  full TypeScript signatures for every `lib/` function, error-handling strategy, and a
  **Correctness Properties** section (8 properties written as "for any ..." statements).
- **tasks.md**: 17 tasks with sub-tasks, each tagged with the requirement numbers it
  satisfies, ordered as a thin vertical slice (deployable at task 14, polish last), plus a
  task dependency graph that Kiro uses to run independent tasks in parallel waves.

When asked to execute tasks, Kiro switched itself into its **Task Execution Orchestrator**:
it read the dependency graph from `tasks.md`, dispatched tasks to sub-agents, and ticked the
checkboxes as tasks completed.

**Compared with vibe coding:** the spec gave every later prompt a stable reference ("execute
tasks 5-7", "requirement 4.15"). When something failed, the fix prompt could point at a
requirement number instead of re-explaining the feature.

## Property-based testing

The design's correctness properties were implemented with **fast-check** (≥100 runs each):
identity, exact offsets, only-links-change, round trip, no double wrap, code is inert,
classification is total, dedup preserves order.

What PBT caught:
- **Property 6 (Code Is Inert)** failed on its first run with the shrunk counterexample
  ``Here is some code: `[` ](http://a.aa)` in the text.`` The generator had put a backtick
  inside inline-code content, which closes the code span early, so the input was not really
  "all code". The property was right; the generator was wrong. Fixed by excluding backticks
  from generated code content.
- **A gap PBT did not catch, found in review:** links with a title (`[t](url "title")`) or
  with parentheses in the URL were silently dropped by the extractor, and every existing
  property still passed because they only checked links that *were* extracted. This led to a
  new **Property 9 (Completeness)**: for markdown built from known link fragments, the
  extractor must return exactly the inserted URLs. _(status: TBD)_

## Agent hooks (`.kiro/hooks/`)

| hook | trigger | action | evidence it ran |
|---|---|---|---|
| Keep README API docs in sync | `PostFileSave` on `app/api/**` or `lib/types.ts` | ask agent: rewrite only the README `## API` section | fired at 14:07 the moment Kiro created `lib/types.ts`, and wrote the API section of README.md in a sub-execution |
| Verify types and tests when the agent stops | `Stop` | run `tsc --noEmit` and `vitest run` | ran automatically at the end of 3 task sessions |
| Spooky copy and accessibility check | `PostFileSave` on `components/**/*.tsx` | ask agent: check labels, colour-only state, accessible names, reduced motion | _(UI not built yet)_ |

## Model choice and friction (honest notes)

- With `--model auto`, two headless runs spent all their turns re-reading files and ended
  without writing anything. Pinning `--model claude-sonnet-4.5` fixed that.
- Sonnet 4.5 was briefly throttled ("high traffic"); the run script now resumes the same
  session by id after a back-off.
- The account hit its monthly Kiro usage limit mid-build. _(how this was resolved: TBD)_

## Not used

- MCP servers and Kiro Powers were not used in this project.
