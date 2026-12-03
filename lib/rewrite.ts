import type { ExtractedLink, ReplacementMap } from './types';

/**
 * Replace URLs in markdown using a map of original -> replacement URLs.
 * Only URLs present in the map are replaced.
 * Text outside replaced ranges is preserved byte-for-byte.
 * Replacements are applied from end to start to maintain offset validity.
 * 
 * @param markdown - The original markdown text
 * @param links - Extracted links with source offsets
 * @param replacements - Map from original URLs to replacement URLs
 * @returns Modified markdown with replacements applied
 */
export function rewriteMarkdown(
  markdown: string,
  links: ExtractedLink[],
  replacements: ReplacementMap
): string {
  // Filter to only links that have replacements
  const linksToReplace = links.filter((link) => replacements.has(link.url));

  // If no replacements, return original markdown unchanged
  if (linksToReplace.length === 0) {
    return markdown;
  }

  // Sort by start offset in DESCENDING order (end to start)
  // This ensures that replacing later offsets doesn't invalidate earlier ones
  const sortedLinks = [...linksToReplace].sort((a, b) => b.start - a.start);

  // Apply replacements from end to start
  let result = markdown;
  for (const link of sortedLinks) {
    const replacement = replacements.get(link.url);
    if (replacement !== undefined) {
      // Replace by string slicing: before + replacement + after
      result = result.slice(0, link.start) + replacement + result.slice(link.end);
    }
  }

  return result;
}
