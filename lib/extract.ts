import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { visit, SKIP } from 'unist-util-visit';
import type { Node } from 'unist';
import type { ExtractedLink, ExtractionResult } from './types';

interface Position {
  start: { offset: number };
  end: { offset: number };
}

interface NodeWithPosition extends Node {
  position?: Position;
  url?: string;
  value?: string;
}

/**
 * Extract all http(s) URLs from markdown, excluding code blocks and inline code.
 * Returns each URL occurrence with its exact source offset.
 */
export function extractLinks(markdown: string): ExtractionResult {
  const links: ExtractedLink[] = [];
  let skippedCount = 0;

  // Parse markdown into AST
  const tree = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .parse(markdown);

  // Visit all nodes in the AST
  visit(tree, (node: NodeWithPosition) => {
    // Skip code blocks and inline code entirely
    if (node.type === 'code' || node.type === 'inlineCode') {
      return SKIP;
    }

    // Extract URL based on node type
    let url: string | undefined;
    let urlStart: number | undefined;
    let urlEnd: number | undefined;

    if (node.type === 'link' || node.type === 'image') {
      // Inline links: [text](url) or images: ![alt](url)
      // Also handles autolinks: <url>
      url = node.url;
      if (url && node.position) {
        const nodeText = markdown.slice(node.position.start.offset, node.position.end.offset);
        
        // Check for autolink format <url>
        if (nodeText.startsWith('<') && nodeText.endsWith('>') && nodeText.length === url.length + 2) {
          // Autolink: the URL is between < and >
          urlStart = node.position.start.offset + 1;
          urlEnd = node.position.end.offset - 1;
        } else {
          // Regular link/image format [text](url) or ![alt](url)
          // Find the ]( sequence and then the URL follows
          const linkParenIndex = nodeText.lastIndexOf('](');
          if (linkParenIndex !== -1) {
            // URL starts after ]( and goes until the final )
            const urlStartInNode = linkParenIndex + 2;
            urlStart = node.position.start.offset + urlStartInNode;
            // The URL ends before the closing ), find it
            const closeParenIndex = nodeText.indexOf(')', urlStartInNode);
            if (closeParenIndex !== -1) {
              urlEnd = node.position.start.offset + closeParenIndex;
            } else {
              urlEnd = urlStart + url.length;
            }
          } else {
            // Fallback: search for the URL directly
            const urlIndex = nodeText.indexOf(url);
            if (urlIndex !== -1) {
              urlStart = node.position.start.offset + urlIndex;
              urlEnd = urlStart + url.length;
            }
          }
        }
      }
    } else if (node.type === 'definition') {
      // Reference definitions: [id]: url
      url = node.url;
      if (url && node.position) {
        // The node position covers the entire [id]: url line
        // Find the URL after the colon
        const nodeText = markdown.slice(node.position.start.offset, node.position.end.offset);
        const urlInNodeIndex = nodeText.indexOf(url);
        if (urlInNodeIndex !== -1) {
          urlStart = node.position.start.offset + urlInNodeIndex;
          urlEnd = urlStart + url.length;
        }
      }
    } else if (node.type === 'url') {
      // GFM bare URLs (like https://example.com appearing raw in text)
      url = node.value;
      if (url && node.position) {
        // For bare URLs, the position should be exact
        urlStart = node.position.start.offset;
        urlEnd = node.position.end.offset;
      }
    }

    // Process extracted URL
    if (url && urlStart !== undefined && urlEnd !== undefined) {
      // Filter URLs
      if (url.startsWith('mailto:')) {
        skippedCount++;
        return;
      }

      if (url.startsWith('#')) {
        skippedCount++;
        return;
      }

      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        skippedCount++;
        return;
      }

      // Verify offset invariant - this is CRITICAL
      const extractedText = markdown.slice(urlStart, urlEnd);
      if (extractedText !== url) {
        // If offsets don't match, we have a bug - log and skip
        console.warn(
          `Offset mismatch: expected "${url}" but got "${extractedText}" ` +
          `at ${urlStart}-${urlEnd} in node type ${node.type}`
        );
        return;
      }

      links.push({
        url,
        start: urlStart,
        end: urlEnd,
      });
    }
  });

  return {
    links,
    skippedCount,
  };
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


