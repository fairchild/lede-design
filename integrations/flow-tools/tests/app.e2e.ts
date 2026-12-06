import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { callTool, modelContextStub, toolsOn } from './model-context';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(modelContextStub);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Inbox' })).toBeVisible();
});

const rows = (page: import('@playwright/test').Page) => page.locator('[data-row-id]');
// The notice, not the live announcer's copy of it.
const notice = (page: import('@playwright/test').Page, text: string) => page.getByRole('region', { name: 'Inbox' }).getByText(text);

test('registers each flow’s tools with WebMCP, with their hints', async ({ page }) => {
  const tools = await toolsOn(page);
  expect(tools.map((t) => t.name).sort()).toEqual(['archive_messages', 'delete_messages', 'find_messages', 'get_appearance', 'read_message', 'set_appearance']);
  expect(tools.find((t) => t.name === 'delete_messages')!.annotations).toEqual({ readOnlyHint: false, consequentialHint: true, untrustedContentHint: false });
  expect(tools.find((t) => t.name === 'find_messages')!.annotations).toMatchObject({ readOnlyHint: true, untrustedContentHint: true });
});

test('one call archives everything from a sender, and the inbox says the assistant did it, with Undo', async ({ page }) => {
  await expect(rows(page)).toHaveCount(18);
  const out = await callTool(page, 'archive_messages', { where: { from: 'Acme' } });
  expect(out).toMatchObject({ ok: true, value: { left: 14 } });
  await expect(rows(page)).toHaveCount(14);
  await expect(page.getByText('Acme Supplies')).toHaveCount(0);
  await expect(notice(page, 'The assistant archived 4 messages.')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(rows(page)).toHaveCount(18);
  await expect(notice(page, 'Restored 4 messages.')).toBeVisible();
});

test('a delete waits for the person, and does nothing when they say no', async ({ page }) => {
  const declined = callTool(page, 'delete_messages', { where: { from: 'Weekly Brief' } });
  const dialog = page.getByRole('alertdialog', { name: 'Delete 3 messages from The Weekly Brief?' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Don’t allow' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Don’t allow' }).click();
  expect(await declined).toEqual({ ok: false, error: expect.stringContaining('The person declined') });
  await expect(rows(page)).toHaveCount(18);

  const allowed = callTool(page, 'delete_messages', { where: { from: 'Weekly Brief' } });
  await dialog.getByRole('button', { name: 'Delete' }).click();
  expect(await allowed).toMatchObject({ ok: true, value: { deleted: [{ id: 'm3' }, { id: 'm11' }, { id: 'm17' }] } });
  await expect(rows(page)).toHaveCount(15);
  await expect(notice(page, 'The assistant deleted 3 messages.')).toBeVisible();
});

test('two deletes at once are asked one after the other', async ({ page }) => {
  const first = callTool(page, 'delete_messages', { where: { from: 'Weekly Brief' } });
  const second = callTool(page, 'delete_messages', { where: { from: 'Digest' } });
  await page.getByRole('alertdialog', { name: 'Delete 3 messages from The Weekly Brief?' }).getByRole('button', { name: 'Delete' }).click();
  expect(await first).toMatchObject({ ok: true });
  await page.getByRole('alertdialog', { name: 'Delete 2 messages from Design Digest?' }).getByRole('button', { name: 'Don’t allow' }).click();
  expect(await second).toMatchObject({ ok: false });
  await expect(rows(page)).toHaveCount(15);
});

test('Escape on the question declines it', async ({ page }) => {
  const declined = callTool(page, 'delete_messages', { where: { ids: ['m1'] } });
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.keyboard.press('Escape');
  expect(await declined).toMatchObject({ ok: false });
  await expect(rows(page)).toHaveCount(18);
});

test('a bad call changes nothing and says why', async ({ page }) => {
  expect(await callTool(page, 'archive_messages', { where: {} })).toEqual({ ok: false, error: expect.stringContaining('Name the messages') });
  await expect(rows(page)).toHaveCount(18);
});

test('the appearance tool changes the theme as the person’s own change does', async ({ page }) => {
  expect(await callTool(page, 'set_appearance', { scheme: 'dark', shape: 'square' })).toMatchObject({ ok: true, value: { summary: 'Dark · Blue · Square corners' } });
  await expect(page.locator('.ft-app')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('link', { name: 'Appearance' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Appearance' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
});

// A known gap, kept as a failing expectation so it shows when fixed: InboxFlow keeps the reader's place when its own
// controls remove a row, but a removal from outside the flow, such as the assistant's, drops focus to <body>.
test('focus moves to the next row when the assistant archives the focused one', async ({ page }) => {
  test.fail();
  await page.locator('[data-row-id="m2"] .ld-row-target').focus();
  await callTool(page, 'archive_messages', { where: { ids: ['m2'] } });
  await expect(rows(page)).toHaveCount(17);
  await expect(page.locator('[data-row-id="m3"] .ld-row-target')).toBeFocused({ timeout: 1000 });
});

for (const scheme of ['light', 'dark'] as const) {
  test(`axe, with the assistant’s notice and its question showing, in ${scheme}`, async ({ page }) => {
    await callTool(page, 'set_appearance', { scheme });
    await callTool(page, 'archive_messages', { where: { from: 'Acme' } });
    await expect(notice(page, 'The assistant archived 4 messages.')).toBeVisible();
    const pending = callTool(page, 'delete_messages', { where: { from: 'Digest' } });
    await expect(page.getByRole('alertdialog')).toBeVisible();
    // Contrast is read once the dialog has faded in.
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
    await page.keyboard.press('Escape');
    await pending;
  });
}
