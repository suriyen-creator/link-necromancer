---
inclusion: fileMatch
fileMatchPattern: "**/*.{tsx,css}"
---

# Spooky UI guide

The UI should feel like a moonlit graveyard, but it is still a developer tool: results
must be scannable at a glance and every state must be readable without the theme.

## Palette (define as CSS variables / Tailwind theme tokens)
| token | hex | use |
|---|---|---|
| `--night` | `#0b0d12` | page background |
| `--crypt` | `#151922` | cards / tombstones |
| `--stone` | `#2a303c` | borders, tombstone edges |
| `--bone` | `#e8e4d8` | primary text |
| `--mist` | `#9aa3b2` | secondary text |
| `--ecto` | `#7cff9b` | **Risen** (resurrected) accents, primary button |
| `--pulse` | `#5ec8ff` | **Still Breathing** (alive) |
| `--blood` | `#ff5a6a` | **Lost Soul** (dead, no snapshot) |
| `--candle` | `#ffb547` | **Restless Spirit** (uncertain) |

Text on backgrounds must meet WCAG AA contrast. State is never conveyed by colour alone:
each card also has an icon and a text label.

## Typography
- Headings: a display font with a horror feel, used sparingly (page title, section titles,
  epitaphs). Load with `next/font/google`, e.g. `Creepster` (OFL).
- Body and URLs: a clean monospace, e.g. `JetBrains Mono` or `IBM Plex Mono` (OFL).

## Motion
- Ambient: slow drifting fog layers (CSS gradients, 30–60 s loops), occasional candle flicker.
- Per result: tombstone fades up from the ground; for **Risen**, a zombie hand (inline SVG)
  bursts out of the dirt (~600 ms, ease-out, slight overshoot).
- Results animate in as they arrive, staggered, never all at once.
- **`prefers-reduced-motion: reduce` disables all non-essential animation** (fog static,
  hands appear without movement).

## Assets
- Only assets we create in code (SVG, CSS) or with clear open licenses. No copyrighted
  characters, logos, sounds or music.

## Labels (spooky name, then plain meaning)
| state | label | subtitle |
|---|---|---|
| alive | Still Breathing | Link works |
| risen | Risen | Dead, restored from Wayback Machine |
| lost | Lost Soul | Dead, no archived copy found |
| restless | Restless Spirit | Could not confirm it is alive |

## Layout
- Mobile first. Graveyard is a responsive grid (1 column on phones, 2–4 on desktop).
- Summary bar at top of results: counts per state, e.g. `12 breathing · 5 risen · 2 lost · 1 restless`.
- Long URLs truncate in the middle with the full URL in a tooltip / `title`.

## Day face (added on the last day)

The app opens as "LinkLint", a plain corporate link checker (light palette, system sans-serif,
labels OK / Fixed / Broken / Unverified / Error). The light switch (bottom right) reveals the
graveyard. Rules:
- Both faces show the same data and do the same thing; only words, palette and decoration change.
- Write copy for both faces with `<Say day night />`; never branch behaviour on the theme.
- The day face may hint that something is wrong (a headline that glitches, a footer whisper),
  but never in a way that hides information.
