import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

// The Integrations page: Overview's entry reaches it, its install command names this release, its SpecView example
// draws and works, and its links name folders that exist. The folders are read from disk, so a renamed or added
// example app fails here.
const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
const FOLDERS = readdirSync('integrations', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
const SPEC = readFileSync('src/pages/docs/examples/json-render-spec.json', 'utf8').trim();
const REPO = 'https://github.com/fairchild/lede-design';

const section = (page: Page, id: string) => page.locator(`section[aria-labelledby="${id}"]`);

test('Overview’s Integrations entry counts the example apps and opens the page, with Overview current', async ({ page }) => {
  await page.goto('/');
  const entry = page.getByRole('region', { name: 'Explore' }).getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Integrations', exact: true }) });
  await expect(entry).toHaveText(new RegExp(`^Integrations ${FOLDERS.length} example apps`));
  await entry.getByRole('link').click();
  await expect(page).toHaveURL(/\/integrations$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Integrations' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
});

test('the install command names this release’s registry', async ({ page }) => {
  await page.goto('/integrations');
  const install = page.locator('.docs-code-example').filter({ has: page.getByRole('button', { name: 'Install commands for SpecView' }) });
  await expect(install.locator('code')).toHaveText(
    `npx shadcn@latest registry add '@lede=https://lede.cloudcompute.com/r/v${version}/{name}.json'\nnpx shadcn@latest add @lede/theme-provider @lede/json-render`,
  );
});

test('SpecView draws the spec it shows, and its switches write the spec’s state', async ({ page }) => {
  await page.goto('/integrations');
  const example = section(page, 'json-render-example');
  await expect(example.locator('.docs-spec').getByRole('heading', { level: 3, name: 'Notifications' })).toBeVisible();
  await expect(example.getByRole('heading', { level: 4, name: 'Delivery' })).toBeVisible();
  const push = example.getByRole('switch', { name: 'Push alerts' });
  const email = example.getByRole('switch', { name: 'Email alerts' });
  await expect(push).toBeChecked();
  await expect(email).not.toBeChecked();
  await email.click();
  await expect(email).toBeChecked();
  const json = example.locator('.docs-code-example').filter({ has: page.getByRole('button', { name: 'The spec as JSON' }) });
  expect(await json.locator('code').textContent()).toBe(SPEC);
});

test('each example app links to its folder on GitHub, and every folder in integrations/ is listed', async ({ page }) => {
  await page.goto('/integrations');
  const links = section(page, 'example-apps').getByRole('link');
  await expect(links).toHaveCount(FOLDERS.length + 1);
  const hrefs = await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
  const folders = hrefs.flatMap((href) => href.match(/\/tree\/main\/(integrations\/[\w-]+)$/)?.[1] ?? []);
  for (const folder of folders) expect(existsSync(`${folder}/README.md`), `${folder}/README.md exists`).toBe(true);
  expect(folders.map((f) => f.replace('integrations/', '')).sort()).toEqual(FOLDERS);
  const files = hrefs.flatMap((href) => href.match(/\/blob\/main\/(integrations\/.+)$/)?.[1] ?? []);
  expect(files.length).toBeGreaterThan(0);
  for (const file of files) expect(existsSync(file), `${file} exists`).toBe(true);
  for (const href of hrefs) expect(href.startsWith(`${REPO}/`), href).toBe(true);
});

test('the Claude section links the guide to publishing a design system, the maintainers’ own and the canvas, and shows how an artifact copies the stylesheet', async ({ page }) => {
  await page.goto('/integrations');
  const claude = section(page, 'claude');
  await expect(claude.getByRole('heading', { level: 2, name: 'Claude' })).toBeVisible();
  const guide = claude.getByRole('link', { name: 'Lede on claude.ai: a design system of your own' });
  await expect(guide).toHaveAttribute('href', `${REPO}/blob/main/docs/claude-design-system.md`);
  expect(existsSync('docs/claude-design-system.md'), 'the guide exists').toBe(true);
  await expect(claude.getByRole('link', { name: 'The Lede design system' })).toHaveAttribute('href', 'https://claude.ai/artifact/Cw9GgaD1zxRk9ewxGMHv4x');
  await expect(claude.getByRole('link', { name: 'the Lede canvas' })).toHaveAttribute('href', /^https:\/\/claude\.ai\/artifact\/7eECQYRQWxSkaJhwRtT4rJ/);
  const code = claude.locator('.docs-code-example').filter({ has: page.getByRole('button', { name: 'Lede in an HTML artifact' }) });
  expect(await code.locator('code').textContent()).toContain('"path": "project/components/bundle.css"');
});

test('the HTML section links the no-build files, and the instructions for Claude name the same release', async ({ page, request }) => {
  await page.goto('/integrations');
  const html = section(page, 'html');
  await expect(html.getByRole('heading', { level: 2, name: 'HTML pages and artifacts' })).toBeVisible();
  const files = `https://cdn.jsdelivr.net/npm/lede-design@${version}`;
  for (const file of ['artifacts.md', 'html.md', 'lede.css']) {
    await expect(html.getByRole('link', { name: file, exact: true })).toHaveAttribute('href', `https://lede.cloudcompute.com/r/${file}`);
    // The build serves the latest release's copy at /r/<file>.
    expect((await request.get(`/r/${file}`)).status(), file).toBe(200);
  }
  const instructions = html.locator('.docs-code-example').filter({ has: page.getByRole('button', { name: 'Instructions for Claude' }) });
  const text = (await instructions.locator('code').textContent())!;
  for (const file of ['artifacts.md', 'html.md', 'lede.css', 'lede-elements.js']) expect(text).toContain(`${files}/${file}`);
  expect(text, 'no other release').not.toMatch(new RegExp(`lede-design@(?!${version.replaceAll('.', '\\.')}/)`));
});
