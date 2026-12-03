/**
 * The "cursed README" demo. Links verified on 2026-12-03:
 * - alive: img.shields.io, developer.mozilla.org, github.com
 * - dead, archived: david-dm.org (connection refused), gemnasium.com (timeout),
 *   bitbucket.org/pypy/pypy (404), www.ohloh.net (TLS error)
 * - restless, archived: www.geocities.com (429 after redirect)
 * - dead, nothing archived with status 200: www.google.com/reader/ (404)
 * The URL inside the fenced code block must be ignored.
 */
export const SAMPLE_FILENAME = 'README.md';

export const SAMPLE_MARKDOWN = `# ghostwriter

A tiny markdown engine, lovingly maintained until it wasn't.

[![dependencies](https://img.shields.io/badge/dependencies-unknown-lightgrey)](https://david-dm.org/expressjs/express)

## Where things lived

- Security alerts came from [Gemnasium](https://gemnasium.com/)
- Our Mercurial mirror sat next to [PyPy on Bitbucket](https://bitbucket.org/pypy/pypy)
- Project stats were tracked on [Ohloh](https://www.ohloh.net/ "open source stats")
- The very first homepage: <http://www.geocities.com/SiliconValley/>
- Release notes went out through [Google Reader](https://www.google.com/reader/)

## Install

\`\`\`bash
# links inside code blocks are left alone
curl -O https://gemnasium.com/install.sh
\`\`\`

## Learn more

Read the docs on https://developer.mozilla.org/ and find the code on [GitHub](https://github.com/).
`;
