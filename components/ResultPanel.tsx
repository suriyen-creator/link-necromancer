"use client";

import { useMemo, useState } from "react";
import { diffLines } from "diff";
import { extractLinks } from "@/lib/extract";
import { rewriteMarkdown } from "@/lib/rewrite";
import {
  buildReplacementMap,
  canResurrect,
  graveState,
  resurrectedFilename,
  snapshotYear,
  STATE_LABELS,
  truncateMiddle,
  type Grave,
  DAY_LABELS,
} from "@/lib/verdict";
import { Say } from "./Say";

interface ResultPanelProps {
  original: string;
  filename?: string;
  graves: Grave[];
  included: ReadonlySet<string>;
  onToggle: (url: string, on: boolean) => void;
}

interface DiffRow {
  kind: "add" | "del" | "gap";
  line?: number;
  text: string;
}

function changedRows(before: string, after: string): DiffRow[] {
  const rows: DiffRow[] = [];
  let oldLine = 1;
  let newLine = 1;
  for (const part of diffLines(before, after)) {
    const lines = part.value.replace(/\n$/, "").split("\n");
    if (part.added) {
      for (const text of lines) rows.push({ kind: "add", line: newLine++, text });
    } else if (part.removed) {
      for (const text of lines) rows.push({ kind: "del", line: oldLine++, text });
    } else {
      if (rows.length > 0) rows.push({ kind: "gap", text: "⋯" });
      oldLine += lines.length;
      newLine += lines.length;
    }
  }
  if (rows.at(-1)?.kind === "gap") rows.pop();
  return rows;
}

export function ResultPanel({ original, filename, graves, included, onToggle }: ResultPanelProps) {
  const [copied, setCopied] = useState(false);

  const repaired = useMemo(() => {
    const links = extractLinks(original).links;
    return rewriteMarkdown(original, links, buildReplacementMap(graves, included));
  }, [original, graves, included]);

  const rows = useMemo(() => changedRows(original, repaired), [original, repaired]);
  const resurrectable = graves.filter(canResurrect);
  const others = graves.filter((g) => !canResurrect(g));
  const downloadName = resurrectedFilename(filename);

  async function copy() {
    await navigator.clipboard.writeText(repaired);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function download() {
    const blob = new Blob([repaired], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = downloadName;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <section aria-labelledby="ritual-title" className="mt-20 rounded-2xl border border-stone bg-crypt/80 p-4 backdrop-blur-sm sm:p-6">
      <h2 id="ritual-title" className="font-display text-4xl text-bone">
        <Say day="Fix links" night="The Ritual" />
      </h2>
      <p className="mt-1 text-sm text-mist">
        <Say
          day="Choose which links to replace. Broken links are selected for you; unverified ones might still work, so they are up to you."
          night="Choose which links to resurrect. Dead links are chosen for you; restless ones might still be alive, so they are up to you."
        />
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <h3 className="text-sm uppercase tracking-[0.2em] text-mist">
            <Say day="Links to replace" night="Links to resurrect" />
          </h3>
          {resurrectable.length === 0 ? (
            <p className="mt-3 text-sm text-mist">
              <Say day="Nothing to fix: no broken link has an archived copy." night="Nothing to raise: no dead link has an archived copy." />
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {resurrectable.map((g) => {
                const on = included.has(g.url);
                const id = `inc-${g.url}`;
                return (
                  <li key={g.url} className="flex items-start gap-3 rounded-lg border border-stone/70 bg-night/50 p-3">
                    <input
                      id={id}
                      type="checkbox"
                      checked={on}
                      onChange={(e) => onToggle(g.url, e.target.checked)}
                      className="mt-1 h-4 w-4 accent-[var(--ecto)]"
                    />
                    <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer text-sm">
                      <span className="block break-all text-bone" title={g.url}>
                        {truncateMiddle(g.url.replace(/^https?:\/\//, ""), 52)}
                      </span>
                      <span className={`text-xs ${g.verdict?.status === "restless" ? "text-candle" : "text-ecto"}`}>
                        <Say
                          day={g.verdict?.status === "restless" ? "Unverified" : "Broken"}
                          night={g.verdict?.status === "restless" ? "Restless" : "Dead"}
                        />{" "}
                        → archived copy from {snapshotYear(g)}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          {others.length > 0 && (
            <details className="mt-4 text-sm text-mist">
              <summary className="cursor-pointer">{others.length} other links (nothing to change)</summary>
              <ul className="mt-2 space-y-1">
                {others.map((g) => (
                  <li key={g.url} className="flex gap-2">
                    <input type="checkbox" disabled checked={false} readOnly aria-label={`${g.url} cannot be resurrected`} className="mt-1 h-4 w-4" />
                    <span className="break-all">
                      {truncateMiddle(g.url.replace(/^https?:\/\//, ""), 44)}{" "}
                      <span className="text-mist/70">
                        (<Say day={DAY_LABELS[graveState(g)].label} night={STATE_LABELS[graveState(g)].label} />)
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm uppercase tracking-[0.2em] text-mist">
              Changes {rows.length > 0 && <span className="normal-case tracking-normal">({included.size} {included.size === 1 ? "link" : "links"})</span>}
            </h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={copy}
                className="rounded-full border border-ecto/50 px-4 py-2 text-sm text-ecto hover:bg-ecto/10"
              >
                {copied ? "Copied ✓" : "Copy markdown"}
              </button>
              <button
                type="button"
                onClick={download}
                className="rounded-full bg-ecto px-4 py-2 text-sm text-night hover:brightness-110"
              >
                Download {downloadName}
              </button>
            </div>
          </div>
          <span className="sr-only" aria-live="polite">{copied ? "Copied to clipboard" : ""}</span>

          {rows.length === 0 ? (
            <p className="mt-3 rounded-lg border border-stone/70 bg-night/50 p-4 text-sm text-mist">
              No changes selected. The markdown is unchanged.
            </p>
          ) : (
            <pre className="mt-3 max-h-[32rem] overflow-auto whitespace-pre-wrap break-all rounded-lg border border-stone/70 bg-night/70 p-3 text-xs leading-6">
              {rows.map((r, i) =>
                r.kind === "gap" ? (
                  <div key={i} className="select-none text-mist/50">⋯</div>
                ) : (
                  <div
                    key={i}
                    className={`pl-14 -indent-14 ${r.kind === "add" ? "bg-ecto/10 text-ecto" : "bg-blood/10 text-blood/90"}`}
                  >
                    <span className="mr-2 inline-block w-8 select-none indent-0 text-right opacity-50">{r.line}</span>
                    <span className="select-none" aria-label={r.kind === "add" ? "added" : "removed"}>
                      {r.kind === "add" ? "+ " : "- "}
                    </span>
                    {r.text}
                  </div>
                )
              )}
            </pre>
          )}
        </div>
      </div>
    </section>
  );
}
