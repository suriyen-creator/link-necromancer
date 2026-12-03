"use client";

import { useRef } from "react";

interface MarkdownInputProps {
  value: string;
  onChange: (value: string, filename?: string) => void;
  onLoadSample: () => void;
  onCheck: () => void;
  onCancel: () => void;
  running: boolean;
  linkCount: number;
}

export function MarkdownInput({
  value,
  onChange,
  onLoadSample,
  onCheck,
  onCancel,
  running,
  linkCount,
}: MarkdownInputProps) {
  const fileInput = useRef<HTMLInputElement>(null);

  async function openFile(file: File | undefined) {
    if (!file) return;
    onChange(await file.text(), file.name);
  }

  return (
    <section aria-labelledby="input-title" className="rounded-2xl border border-stone bg-crypt/80 p-4 backdrop-blur-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="input-title" className="text-sm uppercase tracking-[0.2em] text-mist">
          Paste your markdown
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={running}
            className="rounded-full border border-stone px-4 py-2 text-sm text-bone hover:border-mist disabled:opacity-40"
          >
            Open .md file
          </button>
          <button
            type="button"
            onClick={onLoadSample}
            disabled={running}
            className="rounded-full border border-candle/50 px-4 py-2 text-sm text-candle hover:bg-candle/10 disabled:opacity-40"
          >
            Summon a cursed README
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".md,.markdown,.mdx,.txt,text/markdown,text/plain"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              void openFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      <label htmlFor="markdown" className="sr-only">
        Markdown to check
      </label>
      <textarea
        id="markdown"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void openFile(e.dataTransfer.files?.[0]);
        }}
        spellCheck={false}
        placeholder={"# My project\n\nPaste a README here, drop a .md file, or summon the cursed one above.\n\n[Docs](https://example.com/docs)"}
        className="mt-4 h-64 w-full resize-y rounded-xl border border-stone bg-night/80 p-4 text-sm leading-6 text-bone placeholder:text-mist/50 focus:border-mist focus:outline-none"
      />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-mist">
          {linkCount === 0
            ? "No links yet. Links inside code blocks are ignored."
            : `${linkCount} unique ${linkCount === 1 ? "link" : "links"} ready to check (code blocks ignored)`}
        </p>
        {running ? (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-blood/60 px-6 py-3 text-sm text-blood hover:bg-blood/10"
          >
            Stop digging
          </button>
        ) : (
          <button
            type="button"
            onClick={onCheck}
            disabled={linkCount === 0}
            className="ecto-glow rounded-full bg-ecto px-7 py-3 font-display text-xl tracking-wider text-night transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            Raise the Dead
          </button>
        )}
      </div>
    </section>
  );
}
