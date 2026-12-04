/**
 * Turn what a person pastes ("github.com/owner/repo", a repo URL, a blob URL
 * to a .md file, or a raw.githubusercontent.com URL) into something the
 * browser can fetch directly. Both api.github.com and raw.githubusercontent.com
 * allow cross-origin reads, so the README is fetched by the browser and never
 * passes through our server (no new SSRF surface).
 */
export type GithubSource =
  | { kind: 'readme'; owner: string; repo: string; ref?: string }
  | { kind: 'file'; rawUrl: string; filename: string };

const NAME = /^[A-Za-z0-9_.-]+$/;

export function parseGithubSource(input: string): GithubSource | null {
  let text = input.trim();
  if (!text) return null;
  if (!/^https?:\/\//i.test(text)) text = `https://${text}`;

  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);

  if (host === 'raw.githubusercontent.com') {
    if (parts.length < 4 || !parts.slice(0, 2).every((p) => NAME.test(p))) return null;
    return { kind: 'file', rawUrl: `https://raw.githubusercontent.com/${parts.map(encodeURIComponent).join('/')}`, filename: parts.at(-1)! };
  }

  if (host !== 'github.com' && host !== 'www.github.com') return null;
  if (parts.length < 2) return null;
  const [owner, rawRepo] = parts;
  const repo = rawRepo.replace(/\.git$/, '');
  if (!NAME.test(owner) || !NAME.test(repo)) return null;

  // github.com/o/r/blob/<ref>/<path...>
  if (parts[2] === 'blob' && parts.length >= 5) {
    const rest = parts.slice(3);
    return {
      kind: 'file',
      rawUrl: `https://raw.githubusercontent.com/${owner}/${repo}/${rest.map(encodeURIComponent).join('/')}`,
      filename: rest.at(-1)!,
    };
  }

  // github.com/o/r/tree/<ref> → that branch's README
  if (parts[2] === 'tree' && parts.length >= 4) {
    return { kind: 'readme', owner, repo, ref: parts[3] };
  }

  return { kind: 'readme', owner, repo };
}

export interface FetchedMarkdown {
  markdown: string;
  filename: string;
}

function decodeBase64Utf8(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Fetch the markdown for a parsed source. Throws an Error with a readable message. */
export async function fetchGithubMarkdown(
  source: GithubSource,
  fetchFn: typeof fetch = fetch,
  signal?: AbortSignal
): Promise<FetchedMarkdown> {
  if (source.kind === 'file') {
    const res = await fetchFn(source.rawUrl, { signal });
    if (!res.ok) throw new Error(res.status === 404 ? 'That file was not found on GitHub.' : `GitHub answered ${res.status}.`);
    return { markdown: await res.text(), filename: source.filename };
  }

  const api = `https://api.github.com/repos/${source.owner}/${source.repo}/readme${source.ref ? `?ref=${encodeURIComponent(source.ref)}` : ''}`;
  const res = await fetchFn(api, { signal, headers: { accept: 'application/vnd.github+json' } });
  if (res.status === 404) throw new Error('No README found. Is the repository public?');
  if (res.status === 403 || res.status === 429) throw new Error('GitHub rate limit reached. Paste the README instead, or try again later.');
  if (!res.ok) throw new Error(`GitHub answered ${res.status}.`);
  const body = (await res.json()) as { name?: string; content?: string; encoding?: string };
  if (typeof body.content !== 'string' || body.encoding !== 'base64') throw new Error('GitHub sent an unexpected answer.');
  return { markdown: decodeBase64Utf8(body.content), filename: body.name ?? 'README.md' };
}
