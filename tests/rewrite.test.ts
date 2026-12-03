import { describe, it, expect } from 'vitest';
import { rewriteMarkdown } from '../lib/rewrite';
import type { ExtractedLink, ReplacementMap } from '../lib/types';

describe('rewriteMarkdown', () => {
  it('should return original markdown when replacement map is empty', () => {
    const markdown = '[GitHub](https://github.com)';
    const links: ExtractedLink[] = [
      { url: 'https://github.com', start: 9, end: 27 }
    ];
    const replacements: ReplacementMap = new Map();

    // Verify offset invariant
    expect(markdown.slice(links[0].start, links[0].end)).toBe(links[0].url);

    const result = rewriteMarkdown(markdown, links, replacements);

    expect(result).toBe(markdown);
  });

  it('should replace a single URL correctly', () => {
    const markdown = '[GitHub](https://github.com)';
    const links: ExtractedLink[] = [
      { url: 'https://github.com', start: 9, end: 27 }
    ];
    const replacements: ReplacementMap = new Map([
      ['https://github.com', 'https://web.archive.org/web/20250101000000/https://github.com']
    ]);

    // Verify offset invariant
    expect(markdown.slice(links[0].start, links[0].end)).toBe(links[0].url);

    const result = rewriteMarkdown(markdown, links, replacements);

    expect(result).toBe('[GitHub](https://web.archive.org/web/20250101000000/https://github.com)');
  });

  it('should replace multiple URLs correctly', () => {
    const markdown = '[GitHub](https://github.com) and [Google](https://google.com)';
    const links: ExtractedLink[] = [
      { url: 'https://github.com', start: 9, end: 27 },
      { url: 'https://google.com', start: 42, end: 60 }
    ];
    const replacements: ReplacementMap = new Map([
      ['https://github.com', 'https://web.archive.org/web/20250101/https://github.com'],
      ['https://google.com', 'https://web.archive.org/web/20250102/https://google.com']
    ]);

    // Verify offset invariants
    for (const link of links) {
      expect(markdown.slice(link.start, link.end)).toBe(link.url);
    }

    const result = rewriteMarkdown(markdown, links, replacements);

    expect(result).toBe('[GitHub](https://web.archive.org/web/20250101/https://github.com) and [Google](https://web.archive.org/web/20250102/https://google.com)');
  });

  it('should preserve text outside replaced ranges byte-for-byte', () => {
    const markdown = 'Visit [GitHub](https://github.com) for open source projects!';
    const start = markdown.indexOf('https://github.com');
    const links: ExtractedLink[] = [
      { url: 'https://github.com', start, end: start + 'https://github.com'.length }
    ];
    const replacements: ReplacementMap = new Map([
      ['https://github.com', 'https://archive.example/github']
    ]);

    // Verify offset invariant
    expect(markdown.slice(links[0].start, links[0].end)).toBe(links[0].url);

    const result = rewriteMarkdown(markdown, links, replacements);

    expect(result).toBe('Visit [GitHub](https://archive.example/github) for open source projects!');
    expect(result.startsWith('Visit [GitHub](')).toBe(true);
    expect(result.endsWith(') for open source projects!')).toBe(true);
  });

  it('should return original markdown when no URLs match the replacement map', () => {
    const markdown = '[GitHub](https://github.com)';
    const links: ExtractedLink[] = [
      { url: 'https://github.com', start: 9, end: 27 }
    ];
    const replacements: ReplacementMap = new Map([
      ['https://example.com', 'https://archive.example/example']
    ]);

    const result = rewriteMarkdown(markdown, links, replacements);

    expect(result).toBe(markdown);
  });

  it('should handle partial replacements (some URLs replaced, some not)', () => {
    const markdown = '[GitHub](https://github.com) and [Google](https://google.com) and [Example](https://example.com)';
    const links: ExtractedLink[] = [
      { url: 'https://github.com', start: 9, end: 27 },
      { url: 'https://google.com', start: 42, end: 60 },
      { url: 'https://example.com', start: 76, end: 95 }
    ];
    const replacements: ReplacementMap = new Map([
      ['https://github.com', 'https://archive.org/github'],
      ['https://example.com', 'https://archive.org/example']
      // Note: google.com is NOT in the replacement map
    ]);

    // Verify offset invariants
    for (const link of links) {
      expect(markdown.slice(link.start, link.end)).toBe(link.url);
    }

    const result = rewriteMarkdown(markdown, links, replacements);

    expect(result).toBe('[GitHub](https://archive.org/github) and [Google](https://google.com) and [Example](https://archive.org/example)');
    // Verify that google.com was NOT replaced
    expect(result).toContain('https://google.com');
  });

  it('should handle empty links array', () => {
    const markdown = 'No links here!';
    const links: ExtractedLink[] = [];
    const replacements: ReplacementMap = new Map([
      ['https://example.com', 'https://archive.org/example']
    ]);

    const result = rewriteMarkdown(markdown, links, replacements);

    expect(result).toBe(markdown);
  });

  it('should handle replacements with different lengths', () => {
    const markdown = '[Short](https://a.co)';
    const links: ExtractedLink[] = [
      { url: 'https://a.co', start: 8, end: 20 }
    ];
    const replacements: ReplacementMap = new Map([
      ['https://a.co', 'https://web.archive.org/web/20250101000000/https://a.co']
    ]);

    const result = rewriteMarkdown(markdown, links, replacements);

    expect(result).toBe('[Short](https://web.archive.org/web/20250101000000/https://a.co)');
  });

  it('should handle multiple occurrences of the same URL', () => {
    const markdown = '[Link1](https://example.com) and [Link2](https://example.com)';
    const links: ExtractedLink[] = [
      { url: 'https://example.com', start: 8, end: 27 },
      { url: 'https://example.com', start: 41, end: 60 }
    ];
    const replacements: ReplacementMap = new Map([
      ['https://example.com', 'https://archive.org/example']
    ]);

    // Verify offset invariants
    for (const link of links) {
      expect(markdown.slice(link.start, link.end)).toBe(link.url);
    }

    const result = rewriteMarkdown(markdown, links, replacements);

    expect(result).toBe('[Link1](https://archive.org/example) and [Link2](https://archive.org/example)');
  });

  it('should maintain correct offsets when applying replacements from end to start', () => {
    // This test verifies that the implementation correctly replaces from end to start
    // to avoid offset invalidation issues
    const markdown = '[A](https://a.com) [B](https://b.com) [C](https://c.com)';
    const links: ExtractedLink[] = [
      { url: 'https://a.com', start: 4, end: 17 },
      { url: 'https://b.com', start: 23, end: 36 },
      { url: 'https://c.com', start: 42, end: 55 }
    ];
    const replacements: ReplacementMap = new Map([
      ['https://a.com', 'https://archive.org/a'],
      ['https://b.com', 'https://archive.org/b'],
      ['https://c.com', 'https://archive.org/c']
    ]);

    const result = rewriteMarkdown(markdown, links, replacements);

    expect(result).toBe('[A](https://archive.org/a) [B](https://archive.org/b) [C](https://archive.org/c)');
  });

  it('should handle complex markdown with mixed content', () => {
    const markdown = `# Title

Visit [GitHub](https://github.com) for more info.

## Section

Another link: [Example](https://example.com)

\`\`\`
https://code.example
\`\`\`

Final link: [Google](https://google.com)`;

    const links: ExtractedLink[] = [
      { url: 'https://github.com', start: 24, end: 42 },
      { url: 'https://example.com', start: 92, end: 111 },
      { url: 'https://google.com', start: 165, end: 183 }
    ];

    const replacements: ReplacementMap = new Map([
      ['https://github.com', 'https://archive.org/github'],
      ['https://google.com', 'https://archive.org/google']
      // example.com not replaced
    ]);

    const result = rewriteMarkdown(markdown, links, replacements);

    // Verify specific replacements
    expect(result).toContain('https://archive.org/github');
    expect(result).toContain('https://archive.org/google');
    expect(result).toContain('https://example.com'); // unchanged
    
    // Verify structure preserved
    expect(result).toContain('# Title');
    expect(result).toContain('## Section');
    expect(result).toContain('```\nhttps://code.example\n```');
  });

  it('should handle bare URLs and autolinks', () => {
    const markdown = 'Visit https://github.com or <https://example.com>';
    const links: ExtractedLink[] = [
      { url: 'https://github.com', start: 6, end: 24 },
      { url: 'https://example.com', start: 29, end: 48 }
    ];
    const replacements: ReplacementMap = new Map([
      ['https://github.com', 'https://archive.org/github']
    ]);

    const result = rewriteMarkdown(markdown, links, replacements);

    expect(result).toBe('Visit https://archive.org/github or <https://example.com>');
  });
});
