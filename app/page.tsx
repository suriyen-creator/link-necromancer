import { Necromancer } from "@/components/Necromancer";
import { Say } from "@/components/Say";

const LEGEND = [
  { icon: "💙", day: "OK", label: "Still Breathing", meaning: "link works", cls: "text-pulse" },
  { icon: "🧟", day: "Fixed", label: "Risen", meaning: "dead, restored from the Wayback Machine", cls: "text-ecto" },
  { icon: "🪦", day: "Broken", label: "Lost Soul", meaning: "dead, no archived copy", cls: "text-blood" },
  { icon: "🕯️", day: "Unverified", label: "Restless Spirit", meaning: "could not confirm, may still be alive", cls: "text-candle" },
];

const DAY_MEANING: Record<string, string> = {
  OK: "link works",
  Fixed: "broken, replaced with an archived copy",
  Broken: "broken, no archived copy",
  Unverified: "could not confirm it works",
};

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl overflow-x-clip px-4 pt-14 pb-28 sm:px-8 sm:pt-20">
      <header className="max-w-3xl">
        <p className="text-sm uppercase tracking-[0.3em] text-mist">
          <Say day={<><span className="font-semibold text-ecto">LinkLint</span> · link health for your docs</>} night="Kiroween 2026 · Resurrection" />
        </p>
        <h1 className="display-heading mt-3 font-display text-4xl leading-tight text-bone sm:text-6xl">
          <Say
            day={
              <span className="glitch" data-glitch="Raise the dead.">
                Keep your docs&apos; links healthy.
              </span>
            }
            night={
              <span className="block text-6xl leading-none sm:text-8xl">
                Link <span className="text-ecto">Necromancer</span>
              </span>
            }
          />
        </h1>
        <p className="mt-5 text-lg text-bone/90">
          <Say day="Find broken links in any README. Fix them automatically." night="Your README is a graveyard. Raise the dead." />
        </p>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-mist">
          <Say
            day="Paste markdown or a GitHub repo. Every link is checked, broken ones are replaced with an archived copy from the Internet Archive's Wayback Machine, and you get the fixed file back."
            night="Paste any markdown file or GitHub repo. Every link is checked; the dead ones are dug up from the Internet Archive's Wayback Machine, and you get the repaired markdown back."
          />
        </p>
        <ul className="mt-6 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2" aria-label="Legend">
          {LEGEND.map((l) => (
            <li key={l.label}>
              <Say
                day={
                  <>
                    <span className={`font-semibold ${l.cls}`}>{l.day}</span>
                    <span className="text-mist">: {DAY_MEANING[l.day]}</span>
                  </>
                }
                night={
                  <>
                    <span aria-hidden="true">{l.icon}</span> <span className={l.cls}>{l.label}</span>
                    <span className="text-mist">: {l.meaning}</span>
                  </>
                }
              />
            </li>
          ))}
        </ul>
      </header>

      <div className="mt-12">
        <Necromancer />
      </div>

      <footer className="mt-24 border-t border-stone/60 pt-6 text-xs leading-6 text-mist">
        <p>
          Archived copies come from the{" "}
          <a className="underline underline-offset-4 hover:text-bone" href="https://web.archive.org/" target="_blank" rel="noreferrer noopener">
            Internet Archive&apos;s Wayback Machine
          </a>
          . Links are checked from our server; nothing you paste is stored.
        </p>
        <p>
          Built with Kiro for Kiroween 2026 ·{" "}
          <a className="underline underline-offset-4 hover:text-bone" href="https://github.com/suriyen-creator/link-necromancer" target="_blank" rel="noreferrer noopener">
            Source on GitHub
          </a>{" "}
          · MIT License
        </p>
        <p className="day-only mt-2 text-mist/60 italic">Nothing on the internet ever really dies. Please don&apos;t turn off the lights.</p>
      </footer>
    </main>
  );
}
