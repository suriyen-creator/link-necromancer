import { describe, it, expect } from 'vitest';
import { extractLinks, uniqueUrls } from '../lib/extract';
import { SAMPLE_MARKDOWN } from '../lib/sample';

describe('SAMPLE_MARKDOWN', () => {
  it('contains the verified demo links, in order, and ignores the code block', () => {
    const urls = uniqueUrls(extractLinks(SAMPLE_MARKDOWN).links).map((l) => l.url);
    expect(urls).toEqual([
      'https://img.shields.io/badge/dependencies-unknown-lightgrey',
      'https://david-dm.org/expressjs/express',
      'https://gemnasium.com/',
      'https://bitbucket.org/pypy/pypy',
      'https://www.ohloh.net/',
      'http://www.geocities.com/SiliconValley/',
      'https://www.google.com/reader/',
      'https://developer.mozilla.org/',
      'https://github.com/',
    ]);
    expect(urls).not.toContain('https://gemnasium.com/install.sh');
  });
});
