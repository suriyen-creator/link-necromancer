# 🪦 Link Necromancer

> Your README is a graveyard. Raise the dead.

Paste any markdown file. Link Necromancer checks every link, finds the ones that died
(link rot), raises them from the dead with a Wayback Machine snapshot, and hands you back
the repaired markdown.

Built for **Kiroween 2026**, category **Resurrection**.

- **Live app:** _coming soon_
- **Demo video:** _coming soon_

## How it works
1. Paste markdown, or click **Summon a cursed README** for a demo.
2. Click **Raise the Dead**.
3. Every link becomes a grave in the graveyard:

| State | Meaning |
|---|---|
| 💙 Still Breathing | Link works |
| 🧟 Risen | Dead, restored from the Wayback Machine |
| 🪦 Lost Soul | Dead, no archived copy found |
| 🕯️ Restless Spirit | The site blocked our check; it may still be alive |

4. Choose which links to resurrect, review the diff, then copy or download the repaired markdown.

## Run locally
```bash
npm install
npm run dev     # http://localhost:3000
npm test        # unit + property-based tests
```

## API
_To be documented._

## How Kiro was used
See [`.kiro/`](.kiro) for the steering docs, specs and hooks used to build this project.
_Full write-up coming soon._

## License
[MIT](LICENSE)
