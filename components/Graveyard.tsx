import { countStates, graveState, type Grave } from "@/lib/verdict";
import { Say } from "./Say";
import { Tombstone } from "./Tombstone";

const SUMMARY: { key: "alive" | "risen" | "lost" | "restless" | "unknown"; word: string; dayWord: string; cls: string; icon: string }[] = [
  { key: "alive", word: "breathing", dayWord: "OK", cls: "text-pulse", icon: "💙" },
  { key: "risen", word: "risen", dayWord: "fixed", cls: "text-ecto", icon: "🧟" },
  { key: "lost", word: "lost", dayWord: "broken", cls: "text-blood", icon: "🪦" },
  { key: "restless", word: "restless", dayWord: "unverified", cls: "text-candle", icon: "🕯️" },
  { key: "unknown", word: "unmarked", dayWord: "errors", cls: "text-mist", icon: "❔" },
];

export function Graveyard({ graves }: { graves: Grave[] }) {
  const counts = countStates(graves);
  const checked = graves.length - counts.pending;

  return (
    <section aria-labelledby="graveyard-title" className="mt-14">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="graveyard-title" className="font-display text-4xl text-bone">
          <Say day="Results" night="The Graveyard" />
        </h2>
        <p className="text-sm text-mist" aria-live="polite">
          {counts.pending > 0
            ? `${checked} of ${graves.length} checked…`
            : `${graves.length} ${graves.length === 1 ? "link" : "links"} checked`}
        </p>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-label="Summary">
        {SUMMARY.filter((s) => s.key !== "unknown" || counts.unknown > 0).map((s) => (
          <li key={s.key} className={s.cls}>
            <Say
              day={<>{counts[s.key]} {s.dayWord}</>}
              night={<><span aria-hidden="true">{s.icon}</span> {counts[s.key]} {s.word}</>}
            />
          </li>
        ))}
      </ul>

      {counts.pending === 0 && counts.risen > 0 && (
        <p className="day-only mt-4 text-sm text-mist italic">
          {counts.risen} of these links did not stay dead. Turn off the lights to see what came back.
        </p>
      )}

      <ol className="mt-10 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {graves.map((g) => (
          // keyed by state so the rise animation replays when the verdict lands
          <Tombstone key={`${g.url}|${graveState(g)}`} grave={g} />
        ))}
      </ol>
    </section>
  );
}
