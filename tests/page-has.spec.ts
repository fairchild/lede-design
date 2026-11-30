// #36: a `:has()` on a page's root restyles the whole page whenever anything inside it changes. On the Data table guide
// with 500 rows, two such rules made Back hold the main thread for about 0.6s, half of it restyling. Keep `:has()` on
// elements whose subtree is small, and mark a page's state with an attribute instead.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const SHEETS = ['src/styles/globals.css', 'registry/lede/lede.components.css', 'registry/lede/lede.blocks.css'];
// Elements that hold a whole page or screen.
const ROOTS = ['html', 'body', ':root', '.ld-theme', '.ld-flow', '.ld-shell', '.ld-shell-main', '.ld-wb', '.docs-main'];

test('no stylesheet puts :has() on an element that holds a whole page', ({ isMobile }) => {
  test.skip(isMobile, 'Reads files: one project is enough.');
  const found: string[] = [];
  for (const sheet of SHEETS) {
    const css = readFileSync(sheet, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const root of ROOTS) {
      const escaped = root.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      for (const m of css.matchAll(new RegExp(`(^|[\\s,>~+(])${escaped}(\\[[^\\]]*\\]|\\.[\\w-]+)*:has\\(`, 'gm'))) found.push(`${sheet}: ${root}${m[0].slice(m[1].length + root.length)}`);
    }
  }
  expect(found).toEqual([]);
});
