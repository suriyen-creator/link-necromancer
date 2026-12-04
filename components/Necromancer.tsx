"use client";

import { useMemo, useRef, useState } from "react";
import { extractLinks, uniqueUrls } from "@/lib/extract";
import { fetchGithubMarkdown, parseGithubSource } from "@/lib/github";
import { runWithConcurrency } from "@/lib/pool";
import { SAMPLE_FILENAME, SAMPLE_MARKDOWN } from "@/lib/sample";
import type { LinkVerdict } from "@/lib/types";
import { includeByDefault, type Grave } from "@/lib/verdict";
import { Graveyard } from "./Graveyard";
import { MarkdownInput } from "./MarkdownInput";
import { ResultPanel } from "./ResultPanel";

const MAX_LINKS = 150;
const CONCURRENCY = 5;

function safeUniqueUrls(markdown: string): string[] {
  try {
    return uniqueUrls(extractLinks(markdown).links).map((l) => l.url);
  } catch {
    return [];
  }
}

async function checkOne(url: string, signal: AbortSignal): Promise<Grave> {
  try {
    const res = await fetch(`/api/link?url=${encodeURIComponent(url)}`, { signal });
    const body = (await res.json().catch(() => ({}))) as Partial<LinkVerdict> & { error?: string };
    if (!res.ok || !body.status) {
      return { url, checkError: body.error ?? `Server error ${res.status}` };
    }
    return { url, verdict: body as LinkVerdict };
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    return { url, checkError: "Network error while checking" };
  }
}

export function Necromancer() {
  const [markdown, setMarkdown] = useState("");
  const [filename, setFilename] = useState<string | undefined>();
  const [checked, setChecked] = useState<{ markdown: string; filename?: string } | null>(null);
  const [graves, setGraves] = useState<Grave[]>([]);
  const [included, setIncluded] = useState<Set<string>>(new Set());
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const urls = useMemo(() => safeUniqueUrls(markdown), [markdown]);

  function changeMarkdown(value: string, name?: string) {
    setMarkdown(value);
    if (name !== undefined) setFilename(name);
    setMessage(null);
  }

  async function loadGithub(input: string) {
    setMessage(null);
    const source = parseGithubSource(input);
    if (!source) {
      setMessage("That doesn't look like a GitHub repository or a markdown file on GitHub (try github.com/owner/repo).");
      return;
    }
    try {
      const { markdown: md, filename: name } = await fetchGithubMarkdown(source);
      changeMarkdown(md, name);
    } catch (err) {
      setMessage(err instanceof Error && err.message ? err.message : "Could not fetch from GitHub.");
    }
  }

  async function raise() {
    setMessage(null);
    let found: string[];
    try {
      found = uniqueUrls(extractLinks(markdown).links).map((l) => l.url);
    } catch {
      setMessage("The markdown could not be parsed.");
      return;
    }
    if (found.length === 0) {
      setMessage("No http(s) links found outside code blocks.");
      return;
    }
    if (found.length > MAX_LINKS) {
      setMessage(`Found ${found.length} links; the graveyard holds ${MAX_LINKS} at most. Split the file and try again.`);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setChecked({ markdown, filename });
    setGraves(found.map((url) => ({ url })));
    setIncluded(new Set());
    setRunning(true);

    try {
      await runWithConcurrency(found, CONCURRENCY, async (url) => {
        const grave = await checkOne(url, controller.signal);
        if (controller.signal.aborted) return;
        setGraves((prev) => prev.map((g) => (g.url === url ? grave : g)));
        if (includeByDefault(grave)) setIncluded((prev) => new Set(prev).add(url));
      });
    } catch (err) {
      if ((err as Error).name !== "AbortError") setMessage("Something went wrong while digging.");
    } finally {
      if (abortRef.current === controller) setRunning(false);
    }
  }

  function cancel() {
    abortRef.current?.abort();
    setRunning(false);
    setGraves((prev) => prev.filter((g) => g.verdict || g.checkError));
  }

  function toggle(url: string, on: boolean) {
    setIncluded((prev) => {
      const next = new Set(prev);
      if (on) next.add(url);
      else next.delete(url);
      return next;
    });
  }

  const done = !running && graves.length > 0;
  const stale = checked !== null && checked.markdown !== markdown;

  return (
    <>
      <MarkdownInput
        value={markdown}
        onChange={changeMarkdown}
        onLoadSample={() => changeMarkdown(SAMPLE_MARKDOWN, SAMPLE_FILENAME)}
        onLoadGithub={loadGithub}
        onCheck={raise}
        onCancel={cancel}
        running={running}
        linkCount={urls.length}
      />

      {message && (
        <p role="alert" className="mt-4 rounded-lg border border-blood/40 bg-blood/10 px-4 py-3 text-sm text-blood">
          {message}
        </p>
      )}

      {graves.length > 0 && <Graveyard graves={graves} />}

      {done && checked && (
        <>
          {stale && (
            <p className="mt-10 text-sm text-candle">
              You edited the markdown after the check. The repaired file below is based on the version that was checked; check again to refresh it.
            </p>
          )}
          <ResultPanel
            original={checked.markdown}
            filename={checked.filename}
            graves={graves}
            included={included}
            onToggle={toggle}
          />
        </>
      )}
    </>
  );
}
