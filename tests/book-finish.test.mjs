import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('only project books render a sculpted binding with live title lettering', () => {
  const page = readFileSync(new URL('../src/pages/index.astro', import.meta.url), 'utf8');
  const book = page.match(/item\.kind === 'book' && 'spineDesign' in item && \(([\s\S]*?)\)\}/)?.[1];
  assert.ok(book, 'the shelf should render a complete volume for every project book');
  assert.match(book, /class="book-spine-title">\{item.title\}/);
  assert.match(book, /class="book-spine-render"[^>]*alt=""/);
  assert.doesNotMatch(book, /book-jacket-edge/);
});

test('focus and hover leave the book silhouette in place', () => {
  const css = readFileSync(new URL('../src/styles/spine-designs.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /rotateY\(|--book-angle|--book-lift/);
  assert.match(css, /\.shelf-object\[data-spine-design\]:focus-visible\s*\{\s*outline:/);
});
