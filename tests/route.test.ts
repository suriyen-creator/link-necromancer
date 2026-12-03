import { describe, it, expect, vi, beforeEach } from 'vitest';

const checkLink = vi.fn();
const findSnapshot = vi.fn();

vi.mock('@/lib/check', () => ({ checkLink: (...a: unknown[]) => checkLink(...a) }));
vi.mock('@/lib/wayback', () => ({ findSnapshot: (...a: unknown[]) => findSnapshot(...a) }));

const { GET } = await import('../app/api/link/route');
const { BlockedUrlError } = await import('../lib/ssrf');

function call(url?: string) {
  const q = url === undefined ? '' : `?url=${encodeURIComponent(url)}`;
  return GET(new Request(`http://localhost/api/link${q}`));
}

beforeEach(() => {
  checkLink.mockReset();
  findSnapshot.mockReset();
});

describe('GET /api/link', () => {
  it('400 when url is missing', async () => {
    const res = await call();
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Missing url parameter' });
  });

  it('400 when the URL is blocked', async () => {
    checkLink.mockRejectedValue(new BlockedUrlError('Requests to localhost are not allowed'));
    const res = await call('http://localhost/');
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ url: 'http://localhost/', error: 'Requests to localhost are not allowed' });
  });

  it('alive links skip the Wayback lookup', async () => {
    checkLink.mockResolvedValue({ status: 'alive', httpCode: 200 });
    const res = await call('https://github.com/');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ url: 'https://github.com/', status: 'alive', httpCode: 200 });
    expect(findSnapshot).not.toHaveBeenCalled();
  });

  it('dead links get a snapshot when one exists', async () => {
    const snapshot = { url: 'https://web.archive.org/web/2020/https://gone.example/', timestamp: '2020-01-01T00:00:00Z' };
    checkLink.mockResolvedValue({ status: 'dead', httpCode: 404 });
    findSnapshot.mockResolvedValue(snapshot);
    const res = await call('https://gone.example/');
    expect(await res.json()).toEqual({ url: 'https://gone.example/', status: 'dead', httpCode: 404, snapshot });
  });

  it('restless links are looked up too; no snapshot means no snapshot field', async () => {
    checkLink.mockResolvedValue({ status: 'restless', httpCode: 429 });
    findSnapshot.mockResolvedValue(null);
    const body = await (await call('https://shy.example/')).json();
    expect(findSnapshot).toHaveBeenCalledOnce();
    expect(body).toEqual({ url: 'https://shy.example/', status: 'restless', httpCode: 429 });
  });

  it('500 on unexpected errors', async () => {
    checkLink.mockRejectedValue(new Error('kaboom'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await call('https://x.example/');
    expect(res.status).toBe(500);
  });
});
