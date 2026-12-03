import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { classifyResponse } from '../lib/classify';

describe('classifyResponse', () => {
  it.each([200, 204, 299, 301, 302, 304, 308])('%i is alive', (code) => {
    expect(classifyResponse(code)).toBe('alive');
  });

  it.each([404, 410, 500, 502, 503, 599])('%i is dead', (code) => {
    expect(classifyResponse(code)).toBe('dead');
  });

  it.each([401, 403, 429, 400, 405, 418, 451, 100, 103])('%i is restless', (code) => {
    expect(classifyResponse(code)).toBe('restless');
  });

  it.each([
    'ENOTFOUND',
    'EAI_AGAIN',
    'ECONNREFUSED',
    'ECONNRESET',
    'ETIMEDOUT',
    'CERT_HAS_EXPIRED',
    'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
    'ERR_TLS_CERT_ALTNAME_INVALID',
    'SOMETHING_UNKNOWN',
  ])('error %s is dead', (error) => {
    expect(classifyResponse(undefined, error)).toBe('dead');
  });

  it('an error wins over an http code', () => {
    expect(classifyResponse(200, 'ETIMEDOUT')).toBe('dead');
  });
});

describe('classifyResponse - Property Tests', () => {
  // Feature: link-necromancer, Property 7: Classification Is Total
  it('Property 7: every code 100-599 maps to exactly the documented bucket', () => {
    fc.assert(
      fc.property(fc.integer({ min: 100, max: 599 }), (code) => {
        const expected =
          code >= 200 && code < 400
            ? 'alive'
            : code === 404 || code === 410 || code >= 500
              ? 'dead'
              : 'restless';
        expect(classifyResponse(code)).toBe(expected);
      }),
      { numRuns: 500 }
    );
  });

  it('Property 7: every error string maps to a status', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (error) => {
        expect(['alive', 'dead', 'restless']).toContain(classifyResponse(undefined, error));
      })
    );
  });
});
