import { describe, it, expect } from 'vitest';
import { extractLinks, uniqueUrls } from '../lib/extract';

describe('extractLinks', () => {
  it('should extract inline links with correct offsets', () => {
    const markdown = '[GitHub](https://github.com)';
    const result = extractLinks(markdown);
    
    expect(result.links).toHaveLength(1);
    expect(result.links[0].url).toBe('https://github.com');
    
    // Verify offset invariant
    const extractedText = markdown.slice(result.links[0].start, result.links[0].end);
    expect(extractedText).toBe('https://github.com');
  });

  it('should extract image links with correct offsets', () => {
    const markdown = '![Logo](https://example.com/logo.png)';
    const result = extractLinks(markdown);
    
    expect(result.links).toHaveLength(1);
    expect(result.links[0].url).toBe('https://example.com/logo.png');
    
    // Verify offset invariant
    const extractedText = markdown.slice(result.links[0].start, result.links[0].end);
    expect(extractedText).toBe('https://example.com/logo.png');
  });

  it('should extract reference definition links with correct offsets', () => {
    const markdown = '[ref]: https://example.com/page\n\nText with [ref].';
    const result = extractLinks(markdown);
    
    expect(result.links).toHaveLength(1);
    expect(result.links[0].url).toBe('https://example.com/page');
    
    // Verify offset invariant
    const extractedText = markdown.slice(result.links[0].start, result.links[0].end);
    expect(extractedText).toBe('https://example.com/page');
  });

  it('should extract bare URLs with correct offsets', () => {
    const markdown = 'Visit https://github.com for more info.';
    const result = extractLinks(markdown);
    
    expect(result.links).toHaveLength(1);
    expect(result.links[0].url).toBe('https://github.com');
    
    // Verify offset invariant
    const extractedText = markdown.slice(result.links[0].start, result.links[0].end);
    expect(extractedText).toBe('https://github.com');
  });

  it('should extract autolinks with correct offsets', () => {
    const markdown = '<https://example.com>';
    const result = extractLinks(markdown);
    
    expect(result.links).toHaveLength(1);
    expect(result.links[0].url).toBe('https://example.com');
    
    // Verify offset invariant
    const extractedText = markdown.slice(result.links[0].start, result.links[0].end);
    expect(extractedText).toBe('https://example.com');
  });

  it('should skip URLs in fenced code blocks', () => {
    const markdown = '```\nhttps://example.com\n```';
    const result = extractLinks(markdown);
    
    expect(result.links).toHaveLength(0);
  });

  it('should skip URLs in indented code blocks', () => {
    const markdown = '    https://example.com';
    const result = extractLinks(markdown);
    
    expect(result.links).toHaveLength(0);
  });

  it('should skip URLs in inline code', () => {
    const markdown = 'Use `https://example.com` for testing.';
    const result = extractLinks(markdown);
    
    expect(result.links).toHaveLength(0);
  });

  it('should skip mailto: URLs', () => {
    const markdown = '[Email](mailto:test@example.com)';
    const result = extractLinks(markdown);
    
    expect(result.links).toHaveLength(0);
    expect(result.skippedCount).toBe(1);
  });

  it('should skip relative URLs', () => {
    const markdown = '[Docs](/docs/index.html)';
    const result = extractLinks(markdown);
    
    expect(result.links).toHaveLength(0);
    expect(result.skippedCount).toBe(1);
  });

  it('should skip fragment URLs', () => {
    const markdown = '[Section](#section)';
    const result = extractLinks(markdown);
    
    expect(result.links).toHaveLength(0);
    expect(result.skippedCount).toBe(1);
  });

  it('should extract multiple links', () => {
    const markdown = '[Link1](https://example.com) and [Link2](https://github.com)';
    const result = extractLinks(markdown);
    
    expect(result.links).toHaveLength(2);
    
    // Verify all offsets
    for (const link of result.links) {
      const extractedText = markdown.slice(link.start, link.end);
      expect(extractedText).toBe(link.url);
    }
  });

  it('should handle mixed link types', () => {
    const markdown = `
[Inline](https://example.com)
![Image](https://example.com/img.png)
[ref]: https://github.com
Visit https://google.com directly.
`;
    const result = extractLinks(markdown);
    
    expect(result.links.length).toBeGreaterThan(0);
    
    // Verify all offsets
    for (const link of result.links) {
      const extractedText = markdown.slice(link.start, link.end);
      expect(extractedText).toBe(link.url);
    }
  });
});

describe('uniqueUrls', () => {
  it('should remove duplicate URLs', () => {
    const links = [
      { url: 'https://example.com', start: 0, end: 20 },
      { url: 'https://github.com', start: 25, end: 45 },
      { url: 'https://example.com', start: 50, end: 70 },
    ];
    
    const result = uniqueUrls(links);
    
    expect(result).toHaveLength(2);
    expect(result[0].url).toBe('https://example.com');
    expect(result[1].url).toBe('https://github.com');
  });

  it('should preserve first-seen order', () => {
    const links = [
      { url: 'https://c.com', start: 0, end: 10 },
      { url: 'https://a.com', start: 15, end: 25 },
      { url: 'https://b.com', start: 30, end: 40 },
      { url: 'https://a.com', start: 45, end: 55 },
    ];
    
    const result = uniqueUrls(links);
    
    expect(result).toHaveLength(3);
    expect(result[0].url).toBe('https://c.com');
    expect(result[1].url).toBe('https://a.com');
    expect(result[2].url).toBe('https://b.com');
  });

  it('should return first occurrence of each URL', () => {
    const links = [
      { url: 'https://example.com', start: 0, end: 20 },
      { url: 'https://example.com', start: 50, end: 70 },
    ];
    
    const result = uniqueUrls(links);
    
    expect(result).toHaveLength(1);
    expect(result[0].start).toBe(0);
    expect(result[0].end).toBe(20);
  });
});
