import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { extractLinks } from '../lib/extract';
import { arbKnownMarkdown } from './arbitraries';

const RUNS = { numRuns: 300 };

describe('extractLinks - completeness and robustness', () => {
  // Feature: link-necromancer, Property 9: Completeness
  it('Property 9: returns exactly the URLs written outside code, in source order', () => {
    fc.assert(
      fc.property(arbKnownMarkdown, ({ markdown, urls }) => {
        expect(extractLinks(markdown).links.map((l) => l.url)).toEqual(urls);
      }),
      RUNS
    );
  });

  // Feature: link-necromancer, Property 2 (fuzzed): Offsets Are Exact on any input
  it('Property 2 (fuzz): never throws and offsets are exact for arbitrary strings', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 300 }), (md) => {
        for (const link of extractLinks(md).links) {
          expect(md.slice(link.start, link.end)).toBe(link.url);
        }
      }),
      RUNS
    );
  });

  it('regression: links with titles and parenthesised URLs are not dropped', () => {
    const md =
      '[t](https://a.com "title") and [w](https://en.wikipedia.org/wiki/Foo_(bar)) ' +
      'and <https://b.com/x> and [d](<https://c.com/y>)';
    expect(extractLinks(md).links.map((l) => l.url)).toEqual([
      'https://a.com',
      'https://en.wikipedia.org/wiki/Foo_(bar)',
      'https://b.com/x',
      'https://c.com/y',
    ]);
  });
});
