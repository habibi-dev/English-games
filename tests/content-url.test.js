import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contentUrl, contentBase, GITHUB_CONTENT_BASE } from '../js/bank/content.js';

test('lesson paths stay relative on the website and point at GitHub in the Android shell', () => {
  const previous = globalThis.EGQ_CONTENT_BASE;
  try {
    delete globalThis.EGQ_CONTENT_BASE;
    assert.equal(contentBase(), '');
    assert.equal(contentUrl('content/index.json'), 'content/index.json');
    assert.equal(contentUrl('content/covers/evolve-1.png'), 'content/covers/evolve-1.png');

    globalThis.EGQ_CONTENT_BASE = GITHUB_CONTENT_BASE;
    assert.equal(
      contentUrl('content/index.json'),
      'https://raw.githubusercontent.com/habibi-dev/English-games/master/content/index.json',
    );
    assert.equal(
      contentUrl('content/evolve-1/lesson-01.json'),
      'https://raw.githubusercontent.com/habibi-dev/English-games/master/content/evolve-1/lesson-01.json',
    );
    assert.equal(contentUrl('https://example.com/a.png'), 'https://example.com/a.png');
  } finally {
    if (previous === undefined) delete globalThis.EGQ_CONTENT_BASE;
    else globalThis.EGQ_CONTENT_BASE = previous;
  }
});
