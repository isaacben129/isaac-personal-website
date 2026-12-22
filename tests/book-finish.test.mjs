import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('only project books receive the decorative spine, jacket edge and page block', () => {
  const page = readFileSync(new URL('../src/pages/index.astro', import.meta.url), 'utf8');
  const book = page.match(/item\.kind === 'book' && 'spineDesign' in item && \(([\s\S]*?)\)\}/)?.[1];
  assert.ok(book, 'the shelf should render a complete volume for every project book');
  assert.match(book, /class="book-jacket-edge"/);
  assert.match(book, /class="book-page-block"/);
  assert.match(book, /class="generated-spine-image"/);
});

test('focus and hover leave the book silhouette in place', () => {
  const css = readFileSync(new URL('../src/styles/spine-designs.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /rotateY\(|--book-angle|--book-lift/);
  assert.match(css, /\.shelf-object\[data-spine-design\]:focus-visible\s*\{\s*outline:/);
});
