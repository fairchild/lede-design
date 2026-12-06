import { test, expect, type Page } from '@playwright/test';

// The docs keep their way out on every page and at every width: the sidebar's foot on wide screens, the page's foot on
// narrow ones. It holds GitHub, with its mark, the version's changelog, llms.txt, the docs index for agents, and Looks,
// which the five-place tab bar has no room for; the demo app and Decisions live on Overview.
// The Mode and contrast controls there edit the same appearance as the demo's Settings → Appearance.
const DOCS = ['/', '/foundations', '/components', '/blocks', '/layouts', '/decisions', '/integrations'];
// A prerelease, such as 0.9.1-rc.1, names its suffix too.
const VERSION = /^Version \d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

const footer = (page: Page) => page.locator('.ld-shell-footer, .docs-page-foot').filter({ visible: true });

for (const route of DOCS) {
  test(`${route} · links to GitHub, the changelog, llms.txt and Looks, and nothing else, at every width`, async ({ page }) => {
    await page.goto(route);
    await expect(footer(page)).toHaveCount(1);
    const links = footer(page).getByRole('link');
    await expect(links).toHaveCount(4);
    const github = links.nth(0);
    await expect(github).toHaveAccessibleName('GitHub');
    await expect(github).toHaveAttribute('href', 'https://github.com/fairchild/lede-design');
    await expect(github.locator('svg[aria-hidden="true"]')).toBeVisible();
    // The mark sits on the word's line, so the link is as tall as the one beside it.
    expect((await github.boundingBox())!.height).toBe((await links.nth(1).boundingBox())!.height);
    await expect(links.nth(1)).toHaveAccessibleName(VERSION);
    await expect(links.nth(1)).toHaveAttribute('href', /\/blob\/main\/CHANGELOG\.md$/);
    await expect(links.nth(2)).toHaveAccessibleName('llms.txt');
    await expect(links.nth(2)).toHaveAttribute('href', '/llms.txt');
    await expect(links.nth(3)).toHaveAccessibleName('Looks');
    await expect(links.nth(3)).toHaveAttribute('href', /^\/looks(\?|$)/);
  });
}

test('the llms.txt link loads the file, which the router would answer with Page not found', async ({ page }) => {
  await page.goto('/components');
  await footer(page).getByRole('link', { name: 'llms.txt' }).click();
  await expect(page).toHaveURL(/\/llms\.txt$/);
  await expect(page.locator('body')).toContainText('# Lede');
  expect(await page.evaluate(() => document.contentType)).toBe('text/plain');
});

test('Mode and Increase contrast theme the docs, keep focus and carry into the demo’s Appearance', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/foundations');
  const root = page.locator('.app-root');
  await expect(root).toHaveAttribute('data-theme', 'light');
  const dark = footer(page).getByRole('radio', { name: 'Dark' });
  await dark.check();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(dark).toBeChecked();
  await expect(dark).toBeFocused();
  const contrast = footer(page).getByRole('switch', { name: 'Increase contrast' });
  await contrast.click();
  await expect(root).toHaveAttribute('data-theme', 'dark-hc');
  await expect(contrast).toBeChecked();
  await expect(contrast).toBeFocused();
  await page.getByRole('link', { name: 'Settings → Appearance' }).first().click();
  // The appearance rides along in the URL, so a link to this page shows it too.
  await expect(page).toHaveURL(/\/app\/settings\/appearance\?scheme=dark&contrast=high$/);
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
  await expect(page.getByRole('switch', { name: 'Increase contrast' })).toBeChecked();
});

test('robots.txt is a text file that lets every crawler in', async ({ request }) => {
  const response = await request.get('/robots.txt');
  expect(response.headers()['content-type']).toMatch(/^text\/plain/);
  expect(await response.text()).toBe('User-agent: *\nAllow: /\n');
});
