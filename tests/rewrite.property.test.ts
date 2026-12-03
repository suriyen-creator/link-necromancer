import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { extractLinks } from '../lib/extract';
import { rewriteMarkdown } from '../lib/rewrite';
import { arbKnownMarkdown, arbKnownMarkdownWithMap } from './arbitraries';

const RUNS = { numRuns: 200 };

describe('rewriteMarkdown - Property Tests', () => {
  // Feature: link-necromancer, Property 1: Identity
  it('Property 1: an empty replacement map returns the input unchanged', () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), arbKnownMarkdown.map((d) => d.markdown)), (md) => {
        expect(rewriteMarkdown(md, extractLinks(md).links, new Map())).toBe(md);
      }),
      RUNS
    );
  });

  // Feature: link-necromancer, Property 3: Only Links Change
  it('Property 3: text outside replaced ranges is unchanged', () => {
    fc.assert(
      fc.property(arbKnownMarkdownWithMap, ({ doc, map }) => {
        const links = extractLinks(doc.markdown).links;
        const result = rewriteMarkdown(doc.markdown, links, map);

        // Oracle: walk forward, copying gaps and substituting replaced ranges.
        let expected = '';
        let cursor = 0;
        for (const link of links) {
          expected += doc.markdown.slice(cursor, link.start);
          expected += map.get(link.url) ?? doc.markdown.slice(link.start, link.end);
          cursor = link.end;
        }
        expected += doc.markdown.slice(cursor);

        expect(result).toBe(expected);
      }),
      RUNS
    );
  });

  // Feature: link-necromancer, Property 4: Round Trip
  it('Property 4: extracting from rewritten markdown yields the mapped URL list', () => {
    fc.assert(
      fc.property(arbKnownMarkdownWithMap, ({ doc, map }) => {
        const links = extractLinks(doc.markdown).links;
        const rewritten = rewriteMarkdown(doc.markdown, links, map);
        const after = extractLinks(rewritten).links.map((l) => l.url);
        expect(after).toEqual(links.map((l) => map.get(l.url) ?? l.url));
      }),
      RUNS
    );
  });

  // Feature: link-necromancer, Property 5: No Double Wrap
  it('Property 5: applying the same map to rewritten markdown changes nothing', () => {
    fc.assert(
      fc.property(arbKnownMarkdownWithMap, ({ doc, map }) => {
        const once = rewriteMarkdown(doc.markdown, extractLinks(doc.markdown).links, map);
        const twice = rewriteMarkdown(once, extractLinks(once).links, map);
        expect(twice).toBe(once);
      }),
      RUNS
    );
  });
});
