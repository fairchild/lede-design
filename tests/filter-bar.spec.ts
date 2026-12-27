import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// The FilterBar demo on /blocks, over a DataTable that has all its rows.
test.beforeEach(async ({ page }) => { await page.goto('/blocks'); });

const bar = (page: Page) => page.getByRole('group', { name: 'Filter hosts' });
const demo = (page: Page) => page.locator('section[aria-labelledby="b-filter"] .docs-demo-col');
const rows = (page: Page) => demo(page).locator('[data-row-id]');
const said = (page: Page) => page.locator('[data-live-announcer]');

test('FilterBar narrows by any of a filter’s choices and all of its filters, and its buttons say what’s chosen', async ({ page }) => {
  await expect(rows(page)).toHaveCount(6);
  await expect(bar(page).getByRole('button', { name: 'Clear filters' })).toHaveCount(0);
  await bar(page).getByRole('button', { name: 'Region' }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Oregon' }).click();
  await expect(rows(page)).toHaveCount(3);
  // The menu stays open for another choice.
  await page.getByRole('menuitemcheckbox', { name: 'Tokyo' }).click();
  await expect(page.getByRole('menuitemcheckbox', { checked: true })).toHaveText(['Oregon', 'Tokyo']);
  await expect(rows(page)).toHaveCount(4);
  await page.keyboard.press('Escape');
  await expect(bar(page).getByRole('button', { name: 'Region: 2' })).toBeFocused();
  await bar(page).getByRole('button', { name: 'State' }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Failed' }).click();
  await page.keyboard.press('Escape');
  await expect(bar(page).getByRole('button', { name: 'State: Failed' })).toBeVisible();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('queue-1');
});

test('FilterBar’s search waits for typing to stop, and a choice made meanwhile keeps the text', async ({ page }) => {
  await page.clock.install();
  await bar(page).getByRole('searchbox', { name: 'Search names' }).fill('EDGE');
  await page.clock.runFor(200);
  await expect(rows(page)).toHaveCount(6);
  await page.clock.runFor(100);
  await expect(rows(page)).toHaveCount(3);
  await bar(page).getByRole('searchbox').fill('build');
  await bar(page).getByRole('button', { name: 'State' }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Running' }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('build-2');
});

test('FilterBar reads the number found, and Clear filters empties it and moves focus to the search', async ({ page }) => {
  await expect(said(page)).toHaveCount(0);
  await bar(page).getByRole('searchbox').fill('edge-2');
  await expect(said(page)).toContainText('1 host found');
  await expect(rows(page)).toHaveCount(1);
  await bar(page).getByRole('button', { name: 'Clear filters' }).click();
  await expect(bar(page).getByRole('searchbox')).toBeFocused();
  await expect(bar(page).getByRole('searchbox')).toHaveValue('');
  await expect(rows(page)).toHaveCount(6);
  await expect(said(page)).toContainText('6 hosts found');
});
