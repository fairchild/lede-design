import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { trendTicks } from '../registry/lede/blocks/trend-chart';

// The two TrendCharts on /blocks: a line of ten months and columns of eight weeks.
const chart = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const tip = (page: Page, name: string) => chart(page, name).locator('.ld-trend-tip');

test('trendTicks are round, hold every value and start from zero', () => {
  expect(trendTicks([2, 3, 6])).toEqual([0, 2, 4, 6]);
  expect(trendTicks([1210, 2310])).toEqual([0, 1000, 2000, 3000]);
  expect(trendTicks([-4, 5])).toEqual([-5, 0, 5]);
  expect(trendTicks([0.1, 0.32])).toEqual([0, 0.2, 0.4]);
  expect(trendTicks([0, 0])).toEqual([0, 0.5]);
});

test('TrendChart reads a point at a time with the arrow keys', async ({ page }) => {
  await page.goto('/blocks');
  const read = chart(page, 'People signed in').getByRole('slider', { name: 'People signed in, point by point' });
  await expect(tip(page, 'People signed in')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await read.focus();
  await expect(read).toHaveAttribute('aria-valuetext', 'October: 2,310');
  await expect(tip(page, 'People signed in')).toHaveText('2,310 October');
  await read.press('ArrowLeft');
  await expect(tip(page, 'People signed in')).toHaveText('2,240 September');
  await read.press('Home');
  await expect(read).toHaveAttribute('aria-valuetext', 'January: 1,210');
  // The label stays inside the plot at either end.
  const [plot, label] = await Promise.all([chart(page, 'People signed in').locator('.ld-trend-plot').boundingBox(), tip(page, 'People signed in').boundingBox()]);
  expect(label!.x).toBeGreaterThanOrEqual(plot!.x - 1);
});

test('TrendChart reads the column under the pointer or finger, and lists every number', async ({ page, isMobile }) => {
  await page.goto('/blocks');
  const weeks = chart(page, 'Projects finished each week');
  const plot = weeks.locator('.ld-trend-plot');
  await plot.scrollIntoViewIfNeeded();
  const box = (await plot.boundingBox())!;
  await page.mouse.move(box.x + box.width * (2.5 / 8), box.y + 20);
  if (isMobile) await page.mouse.down();
  await expect(tip(page, 'Projects finished each week')).toHaveText('2 Sep 21');
  await expect(weeks.locator('.ld-trend-column[data-chosen]')).toHaveCount(1);
  if (isMobile) await page.mouse.up();
  await weeks.getByRole('button', { name: 'Show the numbers' }).click();
  await expect(weeks.getByRole('row')).toHaveCount(9);
  await expect(weeks.getByRole('row', { name: 'Oct 26 6' })).toBeVisible();
});
