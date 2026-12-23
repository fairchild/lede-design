import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/** Everything the page complains about, a hydration mismatch included. */
const complaints = (page: Page) => {
  const said: string[] = [];
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) said.push(message.text()); });
  page.on('pageerror', (error) => said.push(error.message));
  return said;
};
const theme = (page: Page) => page.locator('.ld-theme').first();

test('the server’s markup holds the screen before any script runs', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Hosts' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Manage hosts' })).toHaveAttribute('href', '/work');
});

for (const [colorScheme, contrast, expected] of [['light', 'no-preference', 'light'], ['dark', 'no-preference', 'dark'], ['dark', 'more', 'dark-hc']] as const) {
  test(`a ${expected} system gets its theme before React starts, and keeps it after`, async ({ page }) => {
    const said = complaints(page);
    await page.emulateMedia({ colorScheme, contrast });
    let release = () => {};
    const held = new Promise<void>((resolve) => { release = resolve; });
    await page.route('**/_next/static/**/*.js', async (route) => { await held; await route.continue(); });
    await page.goto('/', { waitUntil: 'commit' });
    await expect(theme(page)).toHaveAttribute('data-theme', expected);
    release();
    await page.waitForLoadState('networkidle');
    await expect(theme(page).locator('script')).toHaveCount(0);
    await expect(theme(page)).toHaveAttribute('data-theme', expected);
    expect(said).toEqual([]);
  });
}

test('the theme follows the system when it changes after the page has loaded', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(theme(page).locator('script')).toHaveCount(0);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
});

test('Lede’s links go through Next’s router, and a dialog, a table and a toast work', async ({ page }) => {
  const said = complaints(page);
  await page.goto('/');
  await page.evaluate(() => { (window as unknown as { kept: boolean }).kept = true; });
  await page.getByRole('link', { name: 'Manage hosts' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Manage hosts' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { kept?: boolean }).kept)).toBe(true);
  await page.getByRole('button', { name: 'Add a host' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('edge-3');
  await page.getByRole('dialog').getByRole('button', { name: 'Add' }).click();
  await expect(page.getByRole('table').getByText('edge-3')).toBeVisible();
  await expect(page.getByText('edge-3 added')).toBeVisible();
  expect(said).toEqual([]);
});

test('both pages load clean on their own and pass axe', async ({ page }) => {
  const said = complaints(page);
  for (const path of ['/', '/work']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
  expect(said).toEqual([]);
});
