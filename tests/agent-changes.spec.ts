import { expect, test } from '@playwright/test';

// AgentChanges and AgentMark on the Agent actions page: the list opens on request, states read in words, applied
// changes mark their rows with the old value, and a step only a person may take asks first.
test.describe('AgentChanges', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/agent-actions'); });

  test('opens its list on request, and Undo reads the new state', async ({ page }) => {
    const done = page.getByRole('region', { name: '14 archived by the assistant' });
    await expect(done.getByText('Done', { exact: true })).toBeVisible();
    await expect(done.locator('li')).toHaveCount(14);
    await expect(done.getByRole('list')).toBeHidden();
    await done.getByRole('button', { name: 'Show changes' }).click();
    await expect(done.getByRole('list')).toBeVisible();
    await expect(done.getByRole('button', { name: 'Hide changes' })).toHaveAttribute('aria-expanded', 'true');
    await done.getByRole('button', { name: 'Undo' }).click();
    const back = page.getByRole('region', { name: '14 messages back in the Inbox' });
    await expect(back.getByText('Undone', { exact: true })).toBeVisible();
    const heading = back.getByRole('heading', { name: '14 messages back in the Inbox' });
    await expect(heading).toBeFocused();
    await expect(heading).toHaveAccessibleDescription('Undone · Newsletters older than a week');
  });

  test('applied changes mark each row with its old value, and a dashed edge leaves', async ({ page }) => {
    const proposal = page.getByRole('region', { name: '3 changes from the assistant' });
    await expect(proposal).toHaveCSS('outline-style', 'dashed');
    await expect(proposal.getByRole('listitem').first()).toContainText('was Every message');
    await expect(proposal.getByRole('listitem').first()).toContainText('now Daily at 8 AM');
    await proposal.getByRole('button', { name: 'Apply 3 changes' }).click();
    const applied = page.getByRole('region', { name: '3 settings changed by the assistant' });
    await expect(applied).toHaveCSS('outline-style', 'none');
    const rows = page.getByRole('region', { name: 'Notifications' }).getByRole('listitem');
    await expect(rows.first()).toContainText('Changed by the assistant, was Every message');
    await expect(rows.first()).toContainText('Daily at 8 AM');
    // The old value wraps with the subtitle and is never cut off, on a phone too.
    const mark = rows.first().locator('.ld-agent-mark');
    expect(await mark.evaluate((m) => m.getBoundingClientRect().right <= m.closest('li')!.getBoundingClientRect().right)).toBe(true);
    expect(await mark.evaluate((m) => { const s = m.closest('.ld-row-subtitle') as HTMLElement; return s.scrollWidth <= s.clientWidth; })).toBe(true);
    await applied.getByRole('button', { name: 'Undo' }).click();
    await expect(rows.first()).not.toContainText('Changed by');
  });

  test('a step only a person may take asks in an AlertDialog first', async ({ page }) => {
    const ask = page.getByRole('region', { name: 'The assistant wants to delete 2 drafts' });
    await expect(ask.getByText('Needs you', { exact: true })).toBeVisible();
    await ask.getByRole('button', { name: 'Delete 2 drafts…' }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Delete 2 drafts?' });
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(ask.getByRole('button', { name: 'Delete 2 drafts…' })).toBeFocused();
    await ask.getByRole('button', { name: 'Delete 2 drafts…' }).click();
    await dialog.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('heading', { name: '2 drafts deleted, with your OK' })).toBeFocused();
  });
});
