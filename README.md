# 🪦 Link Necromancer

> Your README is a graveyard. Raise the dead.

Paste any markdown file or a GitHub repo URL. Link Necromancer checks every link, finds the
ones that died (link rot), raises them from the dead with a Wayback Machine snapshot, and
hands you back the repaired markdown.

**Why it matters:** we ran 31 real READMEs through it ([census](docs/CENSUS.md)).
Of the 46 dead links found, **43 (93%) still existed in the Wayback Machine**. In an archived
"awesome" list, 1 link in 7 was dead.

Built with [Kiro](https://kiro.dev) for **Kiroween 2026**, category **Resurrection**.

- **Live app:** https://link-necromancer.vercel.app
- **Demo video:** https://www.youtube.com/watch?v=3T4Uq7N_eaw
- **How Kiro was used:** [docs/KIRO_WRITEUP.md](docs/KIRO_WRITEUP.md)

![The graveyard after checking the demo README](docs/images/graveyard.png)

## Two faces

The app opens as **LinkLint**, a polite corporate link checker. Its headline glitches now and
then, and the footer asks you not to turn off the lights. Do it anyway: the 🌙 switch
(bottom right) brings a lightning flash, then the graveyard: Creepster headlines, tombstones,
zombie hands, and a flashlight that finds the names of dead websites written in the dark.
Same data, same behaviour, two vocabularies. `?night` opens the graveyard directly.

| Day (LinkLint) | Night (Link Necromancer) |
|---|---|
| ![Day face](docs/images/day.png) | ![Night face](docs/images/night.png) |

## How it works

1. Paste markdown, open a `.md` file, type a GitHub URL (`github.com/owner/repo`, a branch,
   or a link to any `.md` file), or click **Summon a cursed README** for a demo.
2. Click **Raise the Dead** (by day: **Check links**). Every unique link is checked (5 at a time, up to 150 links).
3. Each link becomes a grave:

| State | Meaning |
|---|---|
| 💙 Still Breathing | Link works |
| 🧟 Risen | Dead, restored from the Wayback Machine |
| 🪦 Lost Soul | Dead, no archived copy found |
| 🕯️ Restless Spirit | Could not confirm it is alive (blocked our check, rate-limited, or redirects to another site's homepage); an archived copy is offered but not chosen for you |

4. Choose which links to resurrect, review the diff, then copy or download
   `README.resurrected.md`.

### Under the hood

- **Extraction** (`lib/extract.ts`): remark + remark-gfm parse the markdown; inline links,
  images, reference definitions, autolinks and bare URLs are collected with exact source
  offsets. Anything inside code blocks or inline code is ignored.
- **Rewriting** (`lib/rewrite.ts`): replacements are spliced in by offset, from the end of the
  file backwards. Never `String.replace`: a Wayback URL contains the original URL, so
  replacing text would wrap links twice.
- **Checking** (`lib/check.ts`): `HEAD` first, `GET` if the server refuses `HEAD`; redirects
  are followed by hand (at most 5) so every hop is checked; one 8 second budget per link.
  404, 410, 5xx, DNS failures, refused connections, TLS errors and timeouts are dead;
  401/403/429 are restless. A deep link that now lands on a different site's homepage
  (`geocities.com/SiliconValley/` → `yahoo.com/`) is restless too: a "soft death".
- **SSRF guard** (`lib/ssrf.ts`): http(s) only; the hostname is resolved and every address
  must be public unicast (no loopback, private, link-local, CGNAT, multicast or reserved
  ranges, including IPv4-mapped IPv6). The guard runs again on every redirect hop.
- **GitHub input** (`lib/github.ts`): the README is fetched by the browser from the GitHub
  REST API (or `raw.githubusercontent.com` for a file), never by our server.
- **Wayback lookup** (`lib/wayback.ts`): the Availability API first, then the CDX API
  (only snapshots that returned HTTP 200). Archive links always use
  `https://web.archive.org/web/<timestamp>/<original>`.

### Known limitations

- Some sites answer bots differently from browsers; those links show up as Restless rather
  than dead, on purpose.
- "Soft 404" pages that return 200 are only detected in the foreign-homepage case.
- DNS is resolved for the SSRF check and again by `fetch`, so a DNS-rebinding attacker could
  in theory race the two lookups. The function has no access to anything private on Vercel,
  but a self-hosted deployment should add an egress firewall.

## Run locally

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # 202 unit + property-based tests (vitest + fast-check)
npx tsx scripts/census.mts <folder-of-readmes> out.json   # graveyard census via the live API
npm run build
```

## Project layout

```
.kiro/steering/      product, tech, structure and UI rules Kiro reads on every run
.kiro/specs/         requirements.md, design.md, tasks.md written by Kiro spec mode
.kiro/hooks/         README API sync, verify-on-stop, spooky copy check
app/                 page, layout, styles, GET /api/link
components/          MarkdownInput, Graveyard, Tombstone, ZombieHand, ResultPanel
components/theme.ts  day/night state; Say.tsx renders copy for both faces
lib/                 framework-free logic: extract, rewrite, classify, ssrf, check, wayback, pool, github
scripts/census.mts   run folders of READMEs through the live API
docs/CENSUS.md       results of the census (raw data in docs/census/)
tests/               unit tests and property tests (*.property.test.ts)
```

## API

### `GET /api/link`

Check a single URL and retrieve its status with optional Wayback Machine snapshot.

**Query Parameters:**
- `url` (required): The URL to check (must be `http://` or `https://`)

**Response:** `200 OK` with JSON `LinkVerdict`:
```json
{
  "url": "https://example.com/page",
  "status": "dead",
  "httpCode": 404,
  "finalUrl": "https://example.com/page",
  "snapshot": {
    "url": "https://web.archive.org/web/20210101000000/https://example.com/page",
    "timestamp": "2021-01-01T00:00:00Z"
  }
}
```

**Fields:**
- `url` (string): Original URL that was checked
- `status` (string): `"alive"` | `"dead"` | `"restless"`
- `httpCode` (number, optional): HTTP status code if check completed
- `finalUrl` (string, optional): Final URL after redirects (if different)
- `snapshot` (object, optional): Wayback snapshot if found (only for dead/restless)
- `error` (string, optional): Error message if check failed

**Error Responses:**
- `400 Bad Request`: missing `url`, not http(s), longer than 2048 characters, or blocked by the SSRF guard (localhost, private, link-local or reserved address)
- `500 Internal Server Error`: unexpected failure while checking

Successful responses are cached at the edge for an hour (`s-maxage=3600, stale-while-revalidate=86400`).

## How Kiro was used

Kiro CLI wrote the spec (requirements, design with 8 correctness properties, a 17-task
dependency graph), executed the first tasks with its task orchestrator, and ran two agent
hooks during the build. Steering docs kept every run on the same rules. Kiro's monthly usage
limit was reached during task 3.3; the remaining tasks, and the later additions (GitHub
input, day/night faces, census; recorded in the spec as requirements 10-11), were finished with
Claude Code against the same spec. The full, honest account is in [docs/KIRO_WRITEUP.md](docs/KIRO_WRITEUP.md).

## Credits

Archived pages come from the [Internet Archive's Wayback Machine](https://web.archive.org/).
Fonts: Creepster and JetBrains Mono (SIL Open Font License) via Google Fonts.

## License

[MIT](LICENSE)
