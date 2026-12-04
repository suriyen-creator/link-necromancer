/**
 * Graveyard census: run every README in a folder through the live API.
 *
 *   npx tsx scripts/census.mts <folder-of-readmes> <out.json>
 *
 * Links are extracted locally with the app's own extractor, then checked by
 * https://link-necromancer.vercel.app/api/link (5 at a time, one retry on a
 * network error). Large link lists are capped at their first 150 links,
 * the same limit the app uses.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extractLinks, uniqueUrls } from '../lib/extract';
import { runWithConcurrency } from '../lib/pool';
import type { LinkVerdict } from '../lib/types';

const API = 'https://link-necromancer.vercel.app/api/link?url=';
const CAP = 150;

interface Row {
  url: string;
  status: LinkVerdict['status'] | 'blocked' | 'error';
  code?: number;
  error?: string;
  snapshot?: string | null;
}

async function check(url: string): Promise<Row> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(API + encodeURIComponent(url), { signal: AbortSignal.timeout(40_000) });
      const body = (await res.json()) as Partial<LinkVerdict> & { error?: string };
      if (res.status === 400) return { url, status: 'blocked', error: body.error };
      if (res.ok && body.status) {
        return { url, status: body.status, code: body.httpCode, error: body.error, snapshot: body.snapshot?.url ?? null };
      }
    } catch {
      // retry once
    }
  }
  return { url, status: 'error' };
}

const dir = process.argv[2] ?? 'readmes';
const outFile = process.argv[3] ?? 'census.json';
const out = [];

for (const file of readdirSync(dir).sort()) {
  const all = uniqueUrls(extractLinks(readFileSync(`${dir}/${file}`, 'utf8')).links).map((l) => l.url);
  const urls = all.slice(0, CAP);
  const started = Date.now();
  const rows = await runWithConcurrency(urls, 5, check);
  const count = (s: Row['status']) => rows.filter((r) => r.status === s).length;
  const rec = {
    repo: file.replace(/\.md$/, '').replace('_', '/'),
    total: all.length,
    checked: urls.length,
    alive: count('alive'),
    dead: count('dead'),
    restless: count('restless'),
    blocked: count('blocked'),
    error: count('error'),
    risen: rows.filter((r) => r.status === 'dead' && r.snapshot).length,
    secs: Math.round((Date.now() - started) / 1000),
    rows,
  };
  out.push(rec);
  console.log(rec.repo, JSON.stringify({ ...rec, rows: undefined }));
  writeFileSync(outFile, JSON.stringify(out, null, 2));
}
