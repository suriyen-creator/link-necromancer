import { describe, expect, it, vi } from 'vitest';
import { fetchGithubMarkdown, parseGithubSource } from '../lib/github';

describe('parseGithubSource', () => {
  it('accepts owner/repo forms', () => {
    const want = { kind: 'readme', owner: 'request', repo: 'request' };
    expect(parseGithubSource('github.com/request/request')).toEqual(want);
    expect(parseGithubSource('https://github.com/request/request')).toEqual(want);
    expect(parseGithubSource('https://github.com/request/request.git')).toEqual(want);
    expect(parseGithubSource('  https://www.github.com/request/request/  ')).toEqual(want);
    expect(parseGithubSource('https://github.com/request/request#readme')).toEqual(want);
  });

  it('keeps a branch from a tree URL', () => {
    expect(parseGithubSource('https://github.com/o/r/tree/v2')).toEqual({ kind: 'readme', owner: 'o', repo: 'r', ref: 'v2' });
  });

  it('turns a blob URL into a raw URL', () => {
    expect(parseGithubSource('https://github.com/o/r/blob/main/docs/Guide.md')).toEqual({
      kind: 'file',
      rawUrl: 'https://raw.githubusercontent.com/o/r/main/docs/Guide.md',
      filename: 'Guide.md',
    });
  });

  it('passes raw URLs through', () => {
    expect(parseGithubSource('https://raw.githubusercontent.com/o/r/main/README.md')).toEqual({
      kind: 'file',
      rawUrl: 'https://raw.githubusercontent.com/o/r/main/README.md',
      filename: 'README.md',
    });
  });

  it('rejects anything that is not GitHub', () => {
    for (const bad of ['', 'github.com', 'github.com/only-owner', 'https://gitlab.com/o/r', 'https://evil.com/github.com/o/r', 'http://localhost/o/r', 'not a url at all', 'https://github.com/o/r%2F..']) {
      expect(parseGithubSource(bad), bad).toBeNull();
    }
  });
});

describe('fetchGithubMarkdown', () => {
  it('decodes the README from the API (UTF-8 safe)', async () => {
    const text = '# Héllo 👻\n[x](https://a.com)';
    const content = Buffer.from(text, 'utf8').toString('base64');
    const fetchFn = vi.fn(async () => Response.json({ name: 'README.markdown', content, encoding: 'base64' }));
    const got = await fetchGithubMarkdown({ kind: 'readme', owner: 'o', repo: 'r', ref: 'dev' }, fetchFn as typeof fetch);
    expect(got).toEqual({ markdown: text, filename: 'README.markdown' });
    expect(fetchFn).toHaveBeenCalledWith('https://api.github.com/repos/o/r/readme?ref=dev', expect.anything());
  });

  it('explains 404 and rate limits', async () => {
    const f404 = vi.fn(async () => new Response('', { status: 404 }));
    await expect(fetchGithubMarkdown({ kind: 'readme', owner: 'o', repo: 'r' }, f404 as typeof fetch)).rejects.toThrow(/No README/);
    const f403 = vi.fn(async () => new Response('', { status: 403 }));
    await expect(fetchGithubMarkdown({ kind: 'readme', owner: 'o', repo: 'r' }, f403 as typeof fetch)).rejects.toThrow(/rate limit/);
  });

  it('fetches raw files directly', async () => {
    const fetchFn = vi.fn(async () => new Response('# raw'));
    const got = await fetchGithubMarkdown({ kind: 'file', rawUrl: 'https://raw.githubusercontent.com/o/r/main/a.md', filename: 'a.md' }, fetchFn as typeof fetch);
    expect(got).toEqual({ markdown: '# raw', filename: 'a.md' });
  });
});
