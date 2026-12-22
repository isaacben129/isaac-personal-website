import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('only project books receive the decorative spine, cover and page block', () => {
  const page = readFileSync(new URL('../src/pages/index.astro', import.meta.url), 'utf8');
  const book = page.match(/item\.kind === 'book' && 'spineDesign' in item && \(([\s\S]*?)\)\}/)?.[1];
  assert.ok(book, 'the shelf should render a complete volume for every project book');
  assert.match(book, /class="book-cover-face">\s*<b>\{item.title\}<\/b>/);
  assert.match(book, /class="book-page-block"/);
  assert.match(book, /class="generated-spine-image"/);
});
