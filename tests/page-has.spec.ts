// #36: a `:has()` on a page's root restyles the whole page whenever anything inside it changes. On the Data table guide
// with 500 rows, two such rules made Back hold the main thread for about 0.6s, half of it restyling. Keep `:has()` on
// elements whose subtree is small, and mark a page's state with an attribute instead.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const SHEETS = ['src/styles/globals.css', 'registry/lede/lede.components.css', 'registry/lede/lede.blocks.css'];
// Elements that hold a whole page or screen.
const ROOTS = [
  'html', 'body', ':root', '.dark', '[data-theme', '.ld-theme', '.ld-flow', '.ld-page', '.ld-shell', '.ld-shell-main',
  '.ld-wb', '.ld-wb-main', '.ld-wb-body', '.ld-wb-content', '.onboarding-main', '.docs-float-page',
];
// The one exception: the Work page's float hides while focus is in a card layout's bar. That page shows 50 rows, and
// no other page has the class.
const ALLOWED = ['.docs-float-page:has(.ld-dt[data-layout="cards"]'];

/** The compound selector `:has(` at `at` belongs to: back to the nearest combinator, comma or brace outside brackets. */
function compound(css: string, at: number) {
  let depth = 0;
  let i = at;
  while (i > 0) {
    const c = css[i - 1]!;
    if (c === ')' || c === ']') depth++;
    else if (c === '(' || c === '[') depth--;
    else if (depth === 0 && /[\s,>~+{};]/.test(c)) break;
    i--;
  }
  return css.slice(i, at);
}

/** Each `:has()` in `css` whose own compound names a page root, unless it looks only at children or siblings. */
function pageHas(css: string) {
  const found: string[] = [];
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/:has\(\s*([>~+])?/gi)) {
    if (m[1]) continue;
    const own = compound(css, m.index!);
    const rule = css.slice(m.index! - own.length, m.index! + 60).split('{')[0]!.trim();
    if (ALLOWED.some((a) => rule.startsWith(a))) continue;
    const named = ROOTS.some((root) => {
      const escaped = root.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const lead = /^[\w]/.test(root) ? '(^|[\\s,(])' : '';
      return new RegExp(`${lead}${escaped}(?![\\w-])`, 'i').test(own);
    });
    if (named) found.push(rule);
  }
  return found;
}

test('no stylesheet puts :has() on an element that holds a whole page', ({ isMobile }) => {
  test.skip(isMobile, 'Reads files: one project is enough.');
  expect(SHEETS.flatMap((sheet) => pageHas(readFileSync(sheet, 'utf8')).map((rule) => `${sheet}: ${rule}`))).toEqual([]);
});

test('the check finds a root in any place in its compound', ({ isMobile }) => {
  test.skip(isMobile, 'Reads strings: one project is enough.');
  for (const css of [
    '.ld-flow:has(.x) {}',
    '.docs-float-page.ld-flow:has(.x) {}',
    ':is(.ld-flow):has(.x) {}',
    '.ld-flow:not(.a):has(.x) {}',
    '.ld-flow:focus-within:has(.x) {}',
    '@media (x){.ld-flow:has(.x){}}',
    '.ld-flow:HAS(.x) {}',
    'body[data-x]:has(.x) {}',
    '[data-theme="dark"]:has(.x) {}',
    '.docs-float-page:has(.other) {}',
  ]) expect(pageHas(css), css).toHaveLength(1);
  for (const css of ['tbody:has(.x) {}', '.ld-flow-actions:has(.x) {}', '.ld-wb-main:has(> .x) {}', '.ld-flow .row:has(.x) {}'])
    expect(pageHas(css), css).toEqual([]);
});
