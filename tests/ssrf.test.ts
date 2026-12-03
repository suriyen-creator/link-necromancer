import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  assertPublicUrl,
  BlockedUrlError,
  DnsLookupError,
  isBlockedAddress,
} from '../lib/ssrf';
import type { DnsResolver } from '../lib/types';

function resolver(v4: string[] = [], v6: string[] = []): DnsResolver {
  return {
    resolve4: async () => v4,
    resolve6: async () => v6,
  };
}

const failing: DnsResolver = {
  resolve4: async () => {
    throw Object.assign(new Error('nope'), { code: 'ENOTFOUND' });
  },
  resolve6: async () => {
    throw Object.assign(new Error('nope'), { code: 'ENOTFOUND' });
  },
};

describe('isBlockedAddress', () => {
  it.each([
    '127.0.0.1', '127.255.0.9', '::1',
    '10.0.0.1', '172.16.0.1', '172.31.255.255', '192.168.1.1',
    '169.254.169.254', 'fe80::1',
    'fc00::1', 'fd12:3456::1',
    '100.64.0.1', '100.127.255.255',
    '0.0.0.0', '0.1.2.3',
    '224.0.0.1', 'ff02::1',
    '::ffff:10.0.0.1', '::ffff:127.0.0.1',
    '255.255.255.255',
  ])('blocks %s', (ip) => {
    expect(isBlockedAddress(ip)).toBe(true);
  });

  it.each(['93.184.216.34', '140.82.112.3', '2606:4700::6810:84e5', '::ffff:8.8.8.8'])(
    'allows public %s',
    (ip) => {
      expect(isBlockedAddress(ip)).toBe(false);
    }
  );

  it('blocks anything that is not an IP', () => {
    expect(isBlockedAddress('not-an-ip')).toBe(true);
  });
});

describe('assertPublicUrl', () => {
  it('accepts a public hostname and returns its addresses', async () => {
    await expect(assertPublicUrl('https://example.com/x', resolver(['93.184.216.34']))).resolves.toEqual([
      '93.184.216.34',
    ]);
  });

  it.each([
    'http://localhost:3000/',
    'http://LOCALHOST/',
    'http://app.localhost/',
    'http://127.0.0.1/',
    'http://[::1]/',
    'http://169.254.169.254/latest/meta-data/',
    'http://10.0.0.1/',
    'http://2130706433/', // 127.0.0.1 as a decimal integer
    'http://0x7f.1/', // 127.0.0.1 in hex shorthand
    'http://[::ffff:10.0.0.1]/',
  ])('blocks %s without needing DNS', async (url) => {
    await expect(assertPublicUrl(url, failing)).rejects.toBeInstanceOf(BlockedUrlError);
  });

  it.each(['ftp://example.com/', 'file:///etc/passwd', 'javascript:alert(1)', 'not a url'])(
    'rejects %s',
    async (url) => {
      await expect(assertPublicUrl(url, resolver(['93.184.216.34']))).rejects.toBeInstanceOf(
        BlockedUrlError
      );
    }
  );

  it('rejects URLs longer than 2048 characters', async () => {
    const url = 'https://example.com/' + 'a'.repeat(2100);
    await expect(assertPublicUrl(url, resolver(['93.184.216.34']))).rejects.toThrow(/2048/);
  });

  it('blocks a hostname if any resolved address is private (DNS rebinding style)', async () => {
    await expect(
      assertPublicUrl('https://evil.example/', resolver(['93.184.216.34'], ['fd00::1']))
    ).rejects.toBeInstanceOf(BlockedUrlError);
  });

  it('treats a hostname with no addresses as a DNS failure, not a block', async () => {
    const err = await assertPublicUrl('https://gone.example/', failing).catch((e) => e);
    expect(err).toBeInstanceOf(DnsLookupError);
    expect(err.code).toBe('ENOTFOUND');
  });

  it('uses IPv6 addresses when there is no IPv4', async () => {
    await expect(
      assertPublicUrl('https://v6only.example/', resolver([], ['2606:4700::6810:84e5']))
    ).resolves.toEqual(['2606:4700::6810:84e5']);
  });

  it('property: every 10.x.y.z literal is blocked', async () => {
    await fc.assert(
      fc.asyncProperty(fc.tuple(fc.nat(255), fc.nat(255), fc.nat(255)), async ([a, b, c]) => {
        await expect(assertPublicUrl(`http://10.${a}.${b}.${c}/`, failing)).rejects.toBeInstanceOf(
          BlockedUrlError
        );
      }),
      { numRuns: 100 }
    );
  });
});
