import { DAY_LABELS, describeVerdict, graveState, snapshotYear, STATE_LABELS, truncateMiddle, type Grave, type GraveState } from "@/lib/verdict";
import { CandleIcon, CrossIcon, PulseIcon, QuestionIcon, ShovelIcon } from "./icons";
import { Say } from "./Say";
import { useCopy } from "./theme";
import { ZombieHand } from "./ZombieHand";

const STATE_STYLE: Record<GraveState, { text: string; ring: string }> = {
  pending: { text: "text-mist", ring: "" },
  alive: { text: "text-pulse", ring: "" },
  risen: { text: "text-ecto", ring: "ecto-glow" },
  lost: { text: "text-blood", ring: "" },
  restless: { text: "text-candle", ring: "" },
  unknown: { text: "text-mist", ring: "" },
};

function StateIcon({ state }: { state: GraveState }) {
  const cls = "h-9 w-9";
  switch (state) {
    case "alive":
      return <PulseIcon className="h-6 w-12" />;
    case "lost":
      return <CrossIcon className={cls} />;
    case "restless":
      return <CandleIcon className={cls} />;
    case "unknown":
      return <QuestionIcon className={cls} />;
    case "pending":
      return <ShovelIcon className={`${cls} digging`} />;
    case "risen":
      // at night the hand bursts out of the dirt below; by day, a plain mark
      return <span className="day-only text-2xl leading-none" aria-hidden="true">⟲</span>;
  }
}

export function Tombstone({ grave }: { grave: Grave }) {
  const state = graveState(grave);
  const say = useCopy();
  const { label, subtitle } = STATE_LABELS[state];
  const day = DAY_LABELS[state];
  const style = STATE_STYLE[state];
  const detail = describeVerdict(grave);
  const year = snapshotYear(grave);
  const snapshot = grave.verdict?.snapshot;

  return (
    <li
      className={`relative flex flex-col items-center ${state === "pending" ? "" : "grave-enter"}`}
      aria-busy={state === "pending"}
    >
      <article
        className={`tombstone ${style.ring} relative z-10 flex w-full min-h-56 flex-col items-center gap-2 px-5 pt-8 pb-5 text-center`}
        aria-label={`${say(day.label, label)}: ${grave.url}`}
      >
        <div className={`flex h-10 items-center ${style.text}`}>
          <StateIcon state={state} />
        </div>
        <h3 className={`font-display text-2xl tracking-wide ${style.text}`}>
          <Say day={day.label} night={label} />
        </h3>
        <p className="text-xs text-mist">
          <Say day={day.subtitle} night={subtitle} />
        </p>

        <a
          href={grave.url}
          title={grave.url}
          target="_blank"
          rel="noreferrer noopener"
          className={`mt-1 break-all text-sm text-bone underline decoration-stone underline-offset-4 hover:decoration-bone ${
            state === "lost" || state === "risen" ? "line-through decoration-blood/70" : ""
          }`}
        >
          {truncateMiddle(grave.url.replace(/^https?:\/\//, ""), 48)}
        </a>

        {detail && <p className="break-all text-xs text-mist/90">{detail}</p>}

        {snapshot && (
          <a
            href={snapshot.url}
            target="_blank"
            rel="noreferrer noopener"
            className={`mt-auto whitespace-nowrap rounded-full border px-3 py-1 text-xs hover:bg-white/5 ${state === "restless" ? "border-candle/40 text-candle" : "border-ecto/40 text-ecto"}`}
          >
            <Say day={`Archived copy (${year}) ↗`} night={`Archived ${year} ↗`} />
          </a>
        )}
      </article>

      {/* the mound of dirt in front of the stone */}
      <div className="dirt relative z-20 -mt-5 h-8 w-[115%]" aria-hidden="true" />

      {state === "risen" && (
        <div className="zombie-hand pointer-events-none absolute -bottom-1 -right-5 z-30 h-20 w-14 overflow-hidden" aria-hidden="true">
          <ZombieHand className="h-full w-full" />
        </div>
      )}
    </li>
  );
}
