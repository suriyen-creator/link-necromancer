import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { visit, SKIP } from 'unist-util-visit';
import type { Nodes } from 'mdast';
import type { ExtractedLink, ExtractionResult } from './types';

const parser = unified().use(remarkParse).use(remarkGfm);

function isHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/**
 * Find where the raw URL text of a link-like node sits in the source.
 * Returns the absolute [start, end) offsets, or null when the URL is not
 * written verbatim in the source (e.g. it contains escapes or entities, or a
 * GFM `www.` literal that remark expands to `http://www.`).
 */
function locateUrl(
  markdown: string,
  node: Nodes,
  url: string
): [number, number] | null {
  const startOffset = node.position?.start.offset;
  const endOffset = node.position?.end.offset;
  if (startOffset === undefined || endOffset === undefined) return null;

  const nodeText = markdown.slice(startOffset, endOffset);
  let searchFrom = 0;

  if (node.type === 'link' || node.type === 'image') {
    // Inline form `[text](dest "title")`: the destination follows the last `](`.
    // Autolinks `<url>` and GFM literals have no `](` and start at 0.
    const paren = nodeText.lastIndexOf('](');
    if (paren !== -1) searchFrom = paren + 2;
  } else if (node.type === 'definition') {
    // `[label]: dest "title"`: the destination follows the first `]:`.
    const colon = nodeText.indexOf(']:');
    if (colon !== -1) searchFrom = colon + 2;
  }

  const index = nodeText.indexOf(url, searchFrom);
  if (index === -1) return null;
  return [startOffset + index, startOffset + index + url.length];
}

/**
 * Extract all http(s) URLs from markdown, excluding code blocks and inline code.
 * Returns each URL occurrence with its exact source offsets, in source order.
 */
export function extractLinks(markdown: string): ExtractionResult {
  const links: ExtractedLink[] = [];
  let skippedCount = 0;

  const tree = parser.parse(markdown);

  visit(tree, (node: Nodes) => {
    if (node.type === 'code' || node.type === 'inlineCode') {
      return SKIP;
    }
    if (
      node.type !== 'link' &&
      node.type !== 'image' &&
      node.type !== 'definition'
    ) {
      return;
    }

    const url = node.url;
    if (!url || !isHttpUrl(url)) {
      // mailto:, relative paths, #anchors, empty destinations
      skippedCount++;
      return;
    }

    const range = locateUrl(markdown, node, url);
    if (!range) {
      skippedCount++;
      return;
    }

    links.push({ url, start: range[0], end: range[1] });
  });

  // The visitor is depth-first (an outer link is visited before an image
  // nested in its text), so sort to guarantee source order.
  links.sort((a, b) => a.start - b.start);
  return { links, skippedCount };
}

/**
 * Remove duplicate URLs while preserving first-seen order.
 * Returns one ExtractedLink per unique URL (the first occurrence).
 */
export function uniqueUrls(links: ExtractedLink[]): ExtractedLink[] {
  const seen = new Set<string>();
  const unique: ExtractedLink[] = [];

  for (const link of links) {
    if (!seen.has(link.url)) {
      seen.add(link.url);
      unique.push(link);
    }
  }

  return unique;
}
