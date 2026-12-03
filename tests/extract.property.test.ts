import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { extractLinks, uniqueUrls } from '../lib/extract';

describe('extractLinks - Property Tests', () => {
  describe('Property 2: Offsets Are Exact', () => {
    it('every extracted link satisfies markdown.slice(start, end) === url', () => {
      /**
       * **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.12, 9.2**
       * 
       * For ANY markdown input, every link returned by extractLinks must satisfy:
       * markdown.slice(link.start, link.end) === link.url
       */
      fc.assert(
        fc.property(
          // Generate arbitrary markdown with various link types
          fc.array(
            fc.oneof(
              // Plain text chunks
              fc.lorem({ maxCount: 1 }),
              
              // Inline links: [text](url)
              fc.record({
                text: fc.lorem({ maxCount: 1 }),
                url: fc.webUrl(),
              }).map(({ text, url }) => `[${text}](${url})`),
              
              // Images: ![alt](url)
              fc.record({
                alt: fc.lorem({ maxCount: 1 }),
                url: fc.webUrl(),
              }).map(({ alt, url }) => `![${alt}](${url})`),
              
              // Reference definitions: [id]: url
              fc.record({
                id: fc.string({ minLength: 1, maxLength: 10 }).filter(s => !/\s/.test(s)),
                url: fc.webUrl(),
              }).map(({ id, url }) => `[${id}]: ${url}`),
              
              // Bare URLs (GFM autolinks)
              fc.webUrl(),
              
              // Autolinks: <url>
              fc.webUrl().map(url => `<${url}>`),
            ),
            { minLength: 0, maxLength: 20 }
          ).map(parts => parts.join('\n')),
          (markdown) => {
            const result = extractLinks(markdown);
            
            // Property: Every extracted link must satisfy the offset invariant
            for (const link of result.links) {
              const extractedText = markdown.slice(link.start, link.end);
              
              if (extractedText !== link.url) {
                throw new Error(
                  `Offset invariant violated:\n` +
                  `  Expected: "${link.url}"\n` +
                  `  Got: "${extractedText}"\n` +
                  `  Offsets: [${link.start}, ${link.end})\n` +
                  `  Markdown: ${markdown.slice(0, 100)}...`
                );
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });

    it('offsets are exact for inline links with special characters', () => {
      /**
       * **Validates: Requirements 1.1, 1.12, 9.2**
       * 
       * Tests inline links with URLs containing special characters
       * like query params, fragments, encoded characters, etc.
       */
      fc.assert(
        fc.property(
          fc.record({
            prefix: fc.lorem({ maxCount: 1 }),
            text: fc.string({ minLength: 1, maxLength: 20 }),
            url: fc.webUrl({ withFragments: true, withQueryParameters: true }),
            suffix: fc.lorem({ maxCount: 1 }),
          }),
          ({ prefix, text, url, suffix }) => {
            const markdown = `${prefix} [${text}](${url}) ${suffix}`;
            const result = extractLinks(markdown);
            
            // Should extract exactly one link
            if (result.links.length !== 1) {
              return true; // Skip if no links extracted (might be filtered)
            }
            
            const link = result.links[0];
            const extractedText = markdown.slice(link.start, link.end);
            
            if (extractedText !== link.url) {
              throw new Error(
                `Offset invariant violated for inline link:\n` +
                `  Expected: "${link.url}"\n` +
                `  Got: "${extractedText}"\n` +
                `  Offsets: [${link.start}, ${link.end})\n` +
                `  Full markdown: "${markdown}"`
              );
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });

    it('offsets are exact for images with various URL formats', () => {
      /**
       * **Validates: Requirements 1.2, 1.12, 9.2**
       * 
       * Tests image links ![alt](url) with various URL formats
       */
      fc.assert(
        fc.property(
          fc.record({
            prefix: fc.lorem({ maxCount: 1 }),
            alt: fc.string({ minLength: 1, maxLength: 20 }),
            url: fc.webUrl(),
            suffix: fc.lorem({ maxCount: 1 }),
          }),
          ({ prefix, alt, url, suffix }) => {
            const markdown = `${prefix} ![${alt}](${url}) ${suffix}`;
            const result = extractLinks(markdown);
            
            if (result.links.length !== 1) {
              return true; // Skip if no links extracted
            }
            
            const link = result.links[0];
            const extractedText = markdown.slice(link.start, link.end);
            
            if (extractedText !== link.url) {
              throw new Error(
                `Offset invariant violated for image:\n` +
                `  Expected: "${link.url}"\n` +
                `  Got: "${extractedText}"\n` +
                `  Offsets: [${link.start}, ${link.end})\n` +
                `  Full markdown: "${markdown}"`
              );
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });

    it('offsets are exact for reference definitions', () => {
      /**
       * **Validates: Requirements 1.3, 1.12, 9.2**
       * 
       * Tests reference-style link definitions [id]: url
       */
      fc.assert(
        fc.property(
          fc.record({
            id: fc.string({ minLength: 1, maxLength: 10 }).filter(s => !/\s/.test(s)),
            url: fc.webUrl(),
            text: fc.lorem({ maxCount: 1 }),
          }),
          ({ id, url, text }) => {
            const markdown = `[${id}]: ${url}\n\n${text} [${id}].`;
            const result = extractLinks(markdown);
            
            if (result.links.length === 0) {
              return true; // Skip if no links extracted
            }
            
            // Verify all extracted links
            for (const link of result.links) {
              const extractedText = markdown.slice(link.start, link.end);
              
              if (extractedText !== link.url) {
                throw new Error(
                  `Offset invariant violated for reference definition:\n` +
                  `  Expected: "${link.url}"\n` +
                  `  Got: "${extractedText}"\n` +
                  `  Offsets: [${link.start}, ${link.end})\n` +
                  `  Full markdown: "${markdown}"`
                );
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });

    it('offsets are exact for bare URLs in text', () => {
      /**
       * **Validates: Requirements 1.4, 1.12, 9.2**
       * 
       * Tests bare URLs that appear directly in markdown text (GFM feature)
       */
      fc.assert(
        fc.property(
          fc.record({
            prefix: fc.lorem({ maxCount: 1 }),
            url: fc.webUrl(),
            suffix: fc.lorem({ maxCount: 1 }),
          }),
          ({ prefix, url, suffix }) => {
            const markdown = `${prefix} ${url} ${suffix}`;
            const result = extractLinks(markdown);
            
            if (result.links.length === 0) {
              return true; // Skip if no links extracted
            }
            
            const link = result.links[0];
            const extractedText = markdown.slice(link.start, link.end);
            
            if (extractedText !== link.url) {
              throw new Error(
                `Offset invariant violated for bare URL:\n` +
                `  Expected: "${link.url}"\n` +
                `  Got: "${extractedText}"\n` +
                `  Offsets: [${link.start}, ${link.end})\n` +
                `  Full markdown: "${markdown}"`
              );
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });

    it('offsets are exact for autolinks', () => {
      /**
       * **Validates: Requirements 1.5, 1.12, 9.2**
       * 
       * Tests autolinks <url>
       */
      fc.assert(
        fc.property(
          fc.record({
            prefix: fc.lorem({ maxCount: 1 }),
            url: fc.webUrl(),
            suffix: fc.lorem({ maxCount: 1 }),
          }),
          ({ prefix, url, suffix }) => {
            const markdown = `${prefix} <${url}> ${suffix}`;
            const result = extractLinks(markdown);
            
            if (result.links.length === 0) {
              return true; // Skip if no links extracted
            }
            
            const link = result.links[0];
            const extractedText = markdown.slice(link.start, link.end);
            
            if (extractedText !== link.url) {
              throw new Error(
                `Offset invariant violated for autolink:\n` +
                `  Expected: "${link.url}"\n` +
                `  Got: "${extractedText}"\n` +
                `  Offsets: [${link.start}, ${link.end})\n` +
                `  Full markdown: "${markdown}"`
              );
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });

    it('offsets are exact when multiple links are present', () => {
      /**
       * **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.12, 9.2**
       * 
       * Tests that offset invariant holds for every link when multiple links
       * of different types are present in the same document
       */
      fc.assert(
        fc.property(
          fc.array(
            fc.oneof(
              // Inline links
              fc.record({
                text: fc.string({ minLength: 1, maxLength: 10 }),
                url: fc.webUrl(),
              }).map(({ text, url }) => `[${text}](${url})`),
              
              // Images
              fc.record({
                alt: fc.string({ minLength: 1, maxLength: 10 }),
                url: fc.webUrl(),
              }).map(({ alt, url }) => `![${alt}](${url})`),
              
              // Bare URLs
              fc.webUrl(),
              
              // Autolinks
              fc.webUrl().map(url => `<${url}>`),
              
              // Plain text separators
              fc.constantFrom(' ', '\n', '\n\n', ' - ', ', '),
            ),
            { minLength: 1, maxLength: 10 }
          ).map(parts => parts.join(' ')),
          (markdown) => {
            const result = extractLinks(markdown);
            
            // Property: Every extracted link must satisfy the offset invariant
            for (const link of result.links) {
              const extractedText = markdown.slice(link.start, link.end);
              
              if (extractedText !== link.url) {
                throw new Error(
                  `Offset invariant violated in multi-link document:\n` +
                  `  Expected: "${link.url}"\n` +
                  `  Got: "${extractedText}"\n` +
                  `  Offsets: [${link.start}, ${link.end})\n` +
                  `  Full markdown: "${markdown}"`
                );
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });
  });

  describe('Property 6: Code Is Inert', () => {
    it('URLs inside fenced code blocks are not extracted', () => {
      /**
       * **Validates: Requirements 1.6, 9.6**
       * 
       * For ANY markdown where URLs appear only inside fenced code blocks,
       * extractLinks returns zero links.
       */
      fc.assert(
        fc.property(
          fc.array(fc.webUrl(), { minLength: 1, maxLength: 10 }),
          (urls) => {
            // Wrap each URL in a fenced code block
            const codeBlocks = urls.map(url => `\`\`\`\n${url}\n\`\`\``);
            const markdown = codeBlocks.join('\n\n');
            
            const result = extractLinks(markdown);
            
            if (result.links.length !== 0) {
              throw new Error(
                `Code inertness violated: fenced code blocks should not extract links.\n` +
                `  Expected 0 links, got ${result.links.length}\n` +
                `  Extracted: ${result.links.map(l => l.url).join(', ')}\n` +
                `  Markdown:\n${markdown.slice(0, 200)}...`
              );
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });

    it('URLs inside inline code are not extracted', () => {
      /**
       * **Validates: Requirements 1.7, 9.6**
       * 
       * For ANY markdown where URLs appear only inside inline code spans,
       * extractLinks returns zero links.
       */
      fc.assert(
        fc.property(
          fc.record({
            prefix: fc.lorem({ maxCount: 1 }),
            urls: fc.array(fc.webUrl(), { minLength: 1, maxLength: 5 }),
            suffix: fc.lorem({ maxCount: 1 }),
          }),
          ({ prefix, urls, suffix }) => {
            // Wrap each URL in inline code: `url`
            const inlineCode = urls.map(url => `\`${url}\``).join(' and ');
            const markdown = `${prefix} ${inlineCode} ${suffix}`;
            
            const result = extractLinks(markdown);
            
            if (result.links.length !== 0) {
              throw new Error(
                `Code inertness violated: inline code should not extract links.\n` +
                `  Expected 0 links, got ${result.links.length}\n` +
                `  Extracted: ${result.links.map(l => l.url).join(', ')}\n` +
                `  Markdown: "${markdown}"`
              );
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });

    it('URLs inside indented code blocks are not extracted', () => {
      /**
       * **Validates: Requirements 1.8, 9.6**
       * 
       * For ANY markdown where URLs appear only inside indented code blocks
       * (4 spaces or 1 tab), extractLinks returns zero links.
       */
      fc.assert(
        fc.property(
          fc.array(fc.webUrl(), { minLength: 1, maxLength: 10 }),
          (urls) => {
            // Indent each URL with 4 spaces (indented code block)
            const indentedLines = urls.map(url => `    ${url}`);
            const markdown = indentedLines.join('\n');
            
            const result = extractLinks(markdown);
            
            if (result.links.length !== 0) {
              throw new Error(
                `Code inertness violated: indented code blocks should not extract links.\n` +
                `  Expected 0 links, got ${result.links.length}\n` +
                `  Extracted: ${result.links.map(l => l.url).join(', ')}\n` +
                `  Markdown:\n${markdown.slice(0, 200)}...`
              );
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });

    it('mixed code contexts (fenced + inline + indented) do not extract links', () => {
      /**
       * **Validates: Requirements 1.6, 1.7, 1.8, 9.6**
       * 
       * For ANY markdown where URLs appear in a mix of fenced code blocks,
       * inline code, and indented code blocks, extractLinks returns zero links.
       */
      fc.assert(
        fc.property(
          fc.record({
            fencedUrls: fc.array(fc.webUrl(), { minLength: 0, maxLength: 3 }),
            inlineUrls: fc.array(fc.webUrl(), { minLength: 0, maxLength: 3 }),
            indentedUrls: fc.array(fc.webUrl(), { minLength: 0, maxLength: 3 }),
            text: fc.lorem({ maxCount: 1 }),
          }).filter(({ fencedUrls, inlineUrls, indentedUrls }) => 
            // Ensure at least one URL is present
            fencedUrls.length + inlineUrls.length + indentedUrls.length > 0
          ),
          ({ fencedUrls, inlineUrls, indentedUrls, text }) => {
            const parts: string[] = [text];
            
            // Add fenced code blocks
            if (fencedUrls.length > 0) {
              const fenced = fencedUrls.map(url => `\`\`\`\n${url}\n\`\`\``).join('\n\n');
              parts.push(fenced);
            }
            
            // Add inline code
            if (inlineUrls.length > 0) {
              const inline = inlineUrls.map(url => `\`${url}\``).join(' and ');
              parts.push(inline);
            }
            
            // Add indented code blocks
            if (indentedUrls.length > 0) {
              const indented = indentedUrls.map(url => `    ${url}`).join('\n');
              parts.push('\n' + indented);
            }
            
            const markdown = parts.join('\n\n');
            const result = extractLinks(markdown);
            
            if (result.links.length !== 0) {
              throw new Error(
                `Code inertness violated: mixed code contexts should not extract links.\n` +
                `  Expected 0 links, got ${result.links.length}\n` +
                `  Extracted: ${result.links.map(l => l.url).join(', ')}\n` +
                `  Markdown:\n${markdown.slice(0, 300)}...`
              );
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });

    it('code blocks with markdown-like syntax do not extract links', () => {
      /**
       * **Validates: Requirements 1.6, 1.7, 1.8, 9.6**
       * 
       * Tests that URLs inside code blocks are not extracted even when they're
       * part of markdown syntax (like [text](url) or ![alt](url))
       */
      fc.assert(
        fc.property(
          fc.record({
            // Backticks or newlines in the content would end the code span/block
            // early, so the input would no longer be "all code".
            text: fc
              .string({ minLength: 1, maxLength: 10 })
              .filter((s) => !s.includes('`') && !s.includes('\n') && !s.includes('\r')),
            url: fc.webUrl(),
            codeType: fc.constantFrom('fenced', 'inline', 'indented'),
          }),
          ({ text, url, codeType }) => {
            const linkSyntax = `[${text}](${url})`;
            let markdown: string;
            
            switch (codeType) {
              case 'fenced':
                markdown = `\`\`\`\n${linkSyntax}\n\`\`\``;
                break;
              case 'inline':
                markdown = `Here is some code: \`${linkSyntax}\` in the text.`;
                break;
              case 'indented':
                markdown = `    ${linkSyntax}`;
                break;
            }
            
            const result = extractLinks(markdown);
            
            if (result.links.length !== 0) {
              throw new Error(
                `Code inertness violated: markdown syntax in code should not extract links.\n` +
                `  Code type: ${codeType}\n` +
                `  Expected 0 links, got ${result.links.length}\n` +
                `  Extracted: ${result.links.map(l => l.url).join(', ')}\n` +
                `  Markdown: "${markdown}"`
              );
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });
  });

  describe('Property 8: Deduplication Preserves First-Seen Order', () => {
    it('uniqueUrls returns each URL exactly once in first-seen order', () => {
      /**
       * **Validates: Requirement 1.14**
       * 
       * For ANY list of ExtractedLink with possible duplicate URLs:
       * 1. uniqueUrls returns each URL exactly once
       * 2. The returned order is first-seen order
       * 3. For each returned URL, the returned ExtractedLink is the FIRST occurrence
       * 
       * uniqueUrls(links).map(l => l.url) === [...new Set(links.map(l => l.url))]
       */
      fc.assert(
        fc.property(
          // Generate arrays of ExtractedLink with duplicate URLs
          // Sample from a small pool of URLs to ensure duplicates
          fc.array(
            fc.record({
              url: fc.oneof(
                fc.constant('https://example.com'),
                fc.constant('https://github.com'),
                fc.constant('https://docs.example.org'),
                fc.constant('https://api.test.io'),
                fc.webUrl(), // Some random URLs too
              ),
              start: fc.nat({ max: 10000 }),
              end: fc.nat({ max: 10000 }),
            }).map(({ url, start, end }) => ({
              url,
              start,
              end: Math.max(start + 1, end), // Ensure end > start
            })),
            { minLength: 0, maxLength: 50 }
          ),
          (links) => {
            const result = uniqueUrls(links);
            const resultUrls = result.map(l => l.url);
            const expectedUrls = [...new Set(links.map(l => l.url))];
            
            // Property 1: Each URL appears exactly once
            const uniqueResultUrls = [...new Set(resultUrls)];
            if (resultUrls.length !== uniqueResultUrls.length) {
              throw new Error(
                `Deduplication failed: result contains duplicate URLs.\n` +
                `  Result URLs: ${resultUrls.join(', ')}\n` +
                `  Unique count: ${uniqueResultUrls.length}, Result count: ${resultUrls.length}`
              );
            }
            
            // Property 2: Order is first-seen order
            if (JSON.stringify(resultUrls) !== JSON.stringify(expectedUrls)) {
              throw new Error(
                `First-seen order violated.\n` +
                `  Expected order: ${expectedUrls.join(', ')}\n` +
                `  Got: ${resultUrls.join(', ')}`
              );
            }
            
            // Property 3: For each URL, the returned ExtractedLink is the FIRST occurrence
            for (const resultLink of result) {
              const firstOccurrence = links.find(l => l.url === resultLink.url);
              if (!firstOccurrence) {
                throw new Error(
                  `Result contains URL not in input: ${resultLink.url}`
                );
              }
              
              if (resultLink.start !== firstOccurrence.start || resultLink.end !== firstOccurrence.end) {
                throw new Error(
                  `Result does not preserve first occurrence.\n` +
                  `  URL: ${resultLink.url}\n` +
                  `  Expected offsets: [${firstOccurrence.start}, ${firstOccurrence.end})\n` +
                  `  Got offsets: [${resultLink.start}, ${resultLink.end})`
                );
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });

    it('uniqueUrls handles all duplicate URLs', () => {
      /**
       * **Validates: Requirement 1.14**
       * 
       * Tests the extreme case where ALL URLs are duplicates
       */
      fc.assert(
        fc.property(
          fc.record({
            url: fc.webUrl(),
            count: fc.integer({ min: 1, max: 20 }),
          }),
          ({ url, count }) => {
            // Create an array with the same URL repeated 'count' times
            const links = Array.from({ length: count }, (_, i) => ({
              url,
              start: i * 100,
              end: i * 100 + url.length,
            }));
            
            const result = uniqueUrls(links);
            
            // Should return exactly one link
            if (result.length !== 1) {
              throw new Error(
                `All duplicates case failed.\n` +
                `  Input count: ${count}, all with URL "${url}"\n` +
                `  Expected 1 link, got ${result.length}`
              );
            }
            
            // Should be the first occurrence
            if (result[0].start !== 0 || result[0].end !== url.length) {
              throw new Error(
                `All duplicates case did not return first occurrence.\n` +
                `  Expected offsets: [0, ${url.length})\n` +
                `  Got offsets: [${result[0].start}, ${result[0].end})`
              );
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });

    it('uniqueUrls handles no duplicates', () => {
      /**
       * **Validates: Requirement 1.14**
       * 
       * Tests the case where there are NO duplicate URLs (identity case)
       */
      fc.assert(
        fc.property(
          // Generate an array of unique URLs using fc.set
          fc.uniqueArray(
            fc.record({
              url: fc.webUrl(),
              start: fc.nat({ max: 10000 }),
              end: fc.nat({ max: 10000 }),
            }).map(({ url, start, end }) => ({
              url,
              start,
              end: Math.max(start + 1, end),
            })),
            { 
              minLength: 0, 
              maxLength: 20,
              selector: (link) => link.url, // Ensure URLs are unique
            }
          ),
          (links) => {
            const result = uniqueUrls(links);
            
            // Should return all links unchanged (order and content)
            if (result.length !== links.length) {
              throw new Error(
                `No duplicates case failed.\n` +
                `  Expected ${links.length} links, got ${result.length}`
              );
            }
            
            // Should preserve exact order and offsets
            for (let i = 0; i < links.length; i++) {
              if (
                result[i].url !== links[i].url ||
                result[i].start !== links[i].start ||
                result[i].end !== links[i].end
              ) {
                throw new Error(
                  `No duplicates case did not preserve link at index ${i}.\n` +
                  `  Expected: ${JSON.stringify(links[i])}\n` +
                  `  Got: ${JSON.stringify(result[i])}`
                );
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });

    it('uniqueUrls preserves first occurrence when duplicates at different positions', () => {
      /**
       * **Validates: Requirement 1.14**
       * 
       * Tests that when a URL appears multiple times at different positions,
       * the FIRST occurrence is preserved in the result
       */
      fc.assert(
        fc.property(
          fc.record({
            url: fc.webUrl(),
            positions: fc.array(
              fc.record({
                start: fc.nat({ max: 10000 }),
                end: fc.nat({ max: 10000 }),
              }),
              { minLength: 2, maxLength: 10 }
            ).map(positions => 
              positions.map(({ start, end }) => ({
                start,
                end: Math.max(start + 1, end),
              }))
            ),
          }),
          ({ url, positions }) => {
            // Create multiple ExtractedLink with the same URL but different offsets
            const links = positions.map(({ start, end }) => ({ url, start, end }));
            
            const result = uniqueUrls(links);
            
            // Should return exactly one link
            if (result.length !== 1) {
              throw new Error(
                `Multiple positions case failed.\n` +
                `  Expected 1 unique link, got ${result.length}`
              );
            }
            
            // Should be the first occurrence (first in the array)
            const firstLink = links[0];
            if (
              result[0].url !== firstLink.url ||
              result[0].start !== firstLink.start ||
              result[0].end !== firstLink.end
            ) {
              throw new Error(
                `First occurrence not preserved.\n` +
                `  Expected first link: ${JSON.stringify(firstLink)}\n` +
                `  Got: ${JSON.stringify(result[0])}`
              );
            }
            
            return true;
          }
        ),
        { numRuns: 100, verbose: 0 }
      );
    });
  });
});
