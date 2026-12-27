// Lede on a page with no build step, built the way html.md tells a reader to: its page example with markup copied from
// its components, then its live-components example. The files come from this build's /r/, where each release serves
// them, and the pages from html.md itself, so an example that stops working fails here.
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

test.skip(({ isMobile }) => isMobile, 'One page of static markup: desktop is enough.');

const GUIDE = readFileSync('public/r/html.md', 'utf8');
const CDN = `https://cdn.jsdelivr.net/npm/lede-design@${version}/`;
/** The guide's ```html blocks, in order, with the release's CDN URLs pointed at this build's /r/, which holds the same files. */
const HTML = [...GUIDE.matchAll(/```html\n([\s\S]*?)```/g)].map(([, code]) => code.replaceAll(CDN, '/r/'));
/** One component's markup: the last ```html block in its card, which is what its sample renders. */
const markup = (name: string) => {
  const card = new RegExp(`^### ${name}\\n([\\s\\S]*?)(?=^### |^## |(?![\\s\\S]))`, 'm').exec(GUIDE)?.[1];
  const blocks = [...(card ?? '').matchAll(/```html\n([\s\S]*?)```/g)];
  if (!blocks.length) throw new Error(`html.md has no HTML for ${name}`);
  return blocks.at(-1)![1];
};
const THEMES = ['light', 'dark', 'light-hc', 'dark-hc'];
const LOOKS = [...GUIDE.matchAll(/`lede-([a-z-]+)\.css`/g)].map(([, look]) => look).filter((look, i, all) => all.indexOf(look) === i);

/** Serves `html` at a path on the test server's origin, so the page's /r/ links reach this build. */
async function open(page: Page, html: string) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/no-build-test.html', (route) => route.fulfill({ contentType: 'text/html', body: html }));
  await page.goto('/no-build-test.html');
  return errors;
}

test('html.md names the files this build serves, at this release, and dist-npm packs the same files', async ({ request }) => {
  expect(GUIDE).toContain(`Lede ${version} as plain files`);
  expect(HTML[0], 'the page example links the CDN').toContain('href="/r/lede.css"');
  const npm = JSON.parse(readFileSync('dist-npm/package.json', 'utf8')) as { name: string; version: string; files: string[]; repository: { url: string } };
  expect(npm.name).toBe('lede-design');
  expect(npm.version).toBe(version);
  // Trusted publishing on npm compares this with the repository the workflow runs in.
  expect(npm.repository.url).toBe('https://github.com/fairchild/lede-design.git');
  expect(LOOKS.length).toBeGreaterThan(0);
  for (const file of ['lede.css', 'lede.js', 'lede-elements.js', 'lede-copy.js', 'react.js', 'react-dom.js', 'artifacts.md', 'html.md', ...LOOKS.map((look) => `lede-${look}.css`)]) {
    expect(GUIDE, file).toContain(`\`${file}\``);
    expect((await request.get(`/r/${file}`)).status(), file).toBe(200);
    expect(npm.files, file).toContain(file);
    expect(readFileSync(`dist-npm/${file}`, 'utf8'), file).toBe(readFileSync(`public/r/${file}`, 'utf8'));
  }
});

test('the page example with copied markup passes axe in every theme and look', async ({ page }) => {
  const parts = ['Disclosure', 'Button', 'TextField', 'ListGroup', 'StatusText', 'SummaryCard'].map((name) => `<section aria-labelledby="h-${name}"><h2 id="h-${name}" class="text-title-3">${name}</h2>${markup(name)}</section>`);
  const looks = LOOKS.map((look) => `<link rel="stylesheet" href="/r/lede-${look}.css">`).join('\n');
  const html = HTML[0]
    .replace('<!-- Lede components here: copy each one\'s HTML from this file. -->', parts.join('\n'))
    .replace('</head>', `${looks}\n</head>`);
  expect(html, 'the example has the slot the test fills').toContain('<section aria-labelledby="h-TextField">');
  const errors = await open(page, html);
  await expect(page.getByRole('heading', { level: 1, name: 'Weekly review' })).toBeVisible();
  // The stylesheet applied: the theme root has Lede's grouped background, not the browser's default.
  expect(await page.locator('.ld-theme').evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  for (const look of [null, ...LOOKS]) {
    for (const theme of THEMES) {
      await page.evaluate(([t, l]) => {
        document.documentElement.dataset.theme = t!;
        if (l) document.documentElement.dataset.look = l; else delete document.documentElement.dataset.look;
      }, [theme, look]);
      // Colors transition between themes; axe reads them once they've settled.
      await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), `${look ?? 'lede'} · ${theme}`).toEqual([]);
    }
  }
  expect(errors).toEqual([]);
});

test('lede.css reaches the browser whole, so corners are rounded', async ({ page }) => {
  // One closing brace too many and a browser drops the rule after it, with no error anywhere.
  for (const file of ['lede.css', ...LOOKS.map((look) => `lede-${look}.css`)]) {
    const css = readFileSync(`public/r/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|"[^"\n]*"|'[^'\n]*'/g, '');
    let depth = 0;
    for (const [brace] of css.matchAll(/[{}]/g)) {
      depth += brace === '{' ? 1 : -1;
      if (depth < 0) break;
    }
    expect(depth, `${file}: every brace has its pair`).toBe(0);
  }
  await open(page, HTML[0].replace('<!-- Lede components here: copy each one\'s HTML from this file. -->', markup('Button') + markup('TextField')));
  const chain = await page.locator('.ld-theme').first().evaluate((el) => ['xl', 'lg', 'md', 'sm', 'xs'].filter((step) => !getComputedStyle(el).getPropertyValue(`--radius-${step}`)));
  expect(chain, 'steps of the radius chain with no value').toEqual([]);
  for (const part of ['.ld-btn', '.ld-field-input']) {
    expect(await page.locator(part).first().evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius)), part).toBeGreaterThan(0);
  }
});

test('the live-components example mounts Lede and works', async ({ page }) => {
  const live = HTML.find((code) => code.includes('ReactDOM.createRoot'));
  expect(live, 'html.md has a live example').toBeTruthy();
  const head = HTML[0].slice(0, HTML[0].indexOf('<body'));
  const errors = await open(page, `${head}<body style="margin:0"><main>${live}</main></body></html>`);
  const alerts = page.getByRole('button', { name: /Alerts/ });
  await expect(alerts).toHaveAttribute('aria-expanded', 'false');
  await alerts.click();
  const toggle = page.getByRole('switch', { name: 'Push alerts' });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(alerts).toContainText('Push off');
  expect(errors).toEqual([]);
});

test('lede-copy.js gives CodeBlock markup a copy button, as html.md says, and markup alone has none', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const snippet = HTML.find((code) => code.includes('lede-copy.js'));
  expect(snippet, 'html.md shows lede-copy.js').toBeTruthy();
  const off = '<figure class="ld-code" data-copy="off"><pre class="ld-code-pre"><code>no copy</code></pre></figure>';
  const page_ = (body: string) => `<!doctype html><html lang="en" data-theme="light"><head><title>Copy</title><link rel="stylesheet" href="/r/lede.css"></head><body><main class="ld-theme"><h1>Copy</h1>${body}</main></body></html>`;
  // Markup alone: no button that does nothing.
  await open(page, page_(snippet!.replace(/<script[^>]*><\/script>/, '')));
  await expect(page.locator('figure.ld-code')).toBeVisible();
  await expect(page.getByRole('button')).toHaveCount(0);
  await page.unrouteAll();
  const errors = await open(page, page_(`${off}\n${snippet}`));
  const copy = page.getByRole('button', { name: 'Copy Install' });
  await expect(copy).toBeAttached();
  await expect(page.getByRole('button')).toHaveCount(1);
  await page.locator('figure.ld-code').last().hover();
  await copy.click();
  await expect(page.getByRole('status')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('npm install lede-design');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  expect(errors).toEqual([]);
});
