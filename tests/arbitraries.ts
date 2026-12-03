import fc from 'fast-check';

/**
 * Shared fast-check generators for markdown with *known* links.
 *
 * Every generated document comes with the list of http(s) URLs it contains
 * outside code, in source order, so properties can check completeness as well
 * as exactness. Text and URLs avoid characters that need escaping, so every URL
 * appears verbatim in the source.
 */

const lower = 'abcdefghijklmnopqrstuvwxyz';

const word = fc
  .string({ unit: fc.constantFrom(...lower.split('')), minLength: 1, maxLength: 8 });

const words = fc
  .array(word, { minLength: 1, maxLength: 4 })
  .map((ws) => ws.join(' '));

const pathSegment = fc.oneof(
  fc.string({ unit: fc.constantFrom(...(lower + '0123456789-_').split('')), minLength: 1, maxLength: 8 }),
  // Balanced parentheses, as in https://en.wikipedia.org/wiki/Foo_(bar)
  word.map((w) => `Foo_(${w})`)
);

export const arbUrl: fc.Arbitrary<string> = fc
  .record({
    scheme: fc.constantFrom('http', 'https'),
    host: word,
    tld: fc.constantFrom('com', 'org', 'dev', 'io'),
    path: fc.array(pathSegment, { maxLength: 3 }),
  })
  .map(({ scheme, host, tld, path }) =>
    `${scheme}://${host}.${tld}${path.length ? '/' + path.join('/') : ''}`
  );

export interface Fragment {
  /** markdown text of this fragment */
  text: string;
  /** URLs in this fragment that must be extracted, in order */
  urls: string[];
  /** fragments that must be their own block (definitions, fenced code) */
  block: boolean;
}

const inlineLink = fc
  .tuple(words, arbUrl)
  .map(([t, u]): Fragment => ({ text: `[${t}](${u})`, urls: [u], block: false }));

const inlineLinkWithTitle = fc
  .tuple(words, arbUrl, words)
  .map(([t, u, title]): Fragment => ({ text: `[${t}](${u} "${title}")`, urls: [u], block: false }));

const image = fc
  .tuple(words, arbUrl)
  .map(([alt, u]): Fragment => ({ text: `![${alt}](${u})`, urls: [u], block: false }));

const autolink = arbUrl.map((u): Fragment => ({ text: `<${u}>`, urls: [u], block: false }));

// GFM drops trailing punctuation (?!.,:*_~) from bare URL literals, so a bare
// `http://a.com/_` links to `http://a.com/`. Found by Property 9; matches the
// GFM spec, so bare URLs here never end in those characters.
const bareUrl = arbUrl
  .filter((u) => !/[?!.,:*_~]$/.test(u))
  .map((u): Fragment => ({ text: u, urls: [u], block: false }));

const plainText = words.map((t): Fragment => ({ text: t, urls: [], block: false }));

const inlineCode = arbUrl.map((u): Fragment => ({ text: `\`${u}\``, urls: [], block: false }));

const definition = fc
  .tuple(word, arbUrl)
  .map(([id, u]): Fragment => ({ text: `[${id}]: ${u}`, urls: [u], block: true }));

const fencedCode = fc
  .tuple(arbUrl, words)
  .map(([u, t]): Fragment => ({ text: '```\n' + `[${t}](${u}) ${u}\n` + '```', urls: [], block: true }));

export const arbFragment: fc.Arbitrary<Fragment> = fc.oneof(
  inlineLink,
  inlineLinkWithTitle,
  image,
  autolink,
  bareUrl,
  plainText,
  inlineCode,
  definition,
  fencedCode
);

export interface KnownMarkdown {
  markdown: string;
  /** every URL outside code, in source order */
  urls: string[];
}

/**
 * Markdown assembled from fragments: inline fragments are joined with spaces
 * into paragraphs, block fragments stand alone between blank lines.
 */
export const arbKnownMarkdown: fc.Arbitrary<KnownMarkdown> = fc
  .array(arbFragment, { maxLength: 12 })
  .map((fragments) => {
    const blocks: string[] = [];
    let paragraph: string[] = [];
    const flush = () => {
      if (paragraph.length) blocks.push(paragraph.join(' '));
      paragraph = [];
    };
    for (const f of fragments) {
      if (f.block) {
        flush();
        blocks.push(f.text);
      } else {
        paragraph.push(f.text);
      }
    }
    flush();
    return {
      markdown: blocks.join('\n\n'),
      urls: fragments.flatMap((f) => f.urls),
    };
  });

export function waybackUrl(url: string): string {
  return `https://web.archive.org/web/20200101000000/${url}`;
}

/** A replacement map over a random subset of the document's URLs. */
export const arbKnownMarkdownWithMap: fc.Arbitrary<{
  doc: KnownMarkdown;
  map: Map<string, string>;
}> = arbKnownMarkdown.chain((doc) =>
  fc
    .subarray([...new Set(doc.urls)])
    .map((chosen) => ({ doc, map: new Map(chosen.map((u) => [u, waybackUrl(u)])) }))
);
