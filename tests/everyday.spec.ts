import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Select, RadioGroup, Dialog, Notice and Toast, on /fixtures/everyday.
test.beforeEach(async ({ page }) => { await page.goto('/fixtures/everyday'); });

const form = (page: Page) => page.getByRole('region', { name: 'Host form' });
const toasts = (page: Page) => page.getByRole('region', { name: 'Notifications' });

test('Select and RadioGroup submit their values, and a required one stops the form until it has a choice', async ({ page }) => {
  const submit = form(page).getByRole('button', { name: 'Create host' });
  const region = page.getByRole('combobox', { name: 'Region' });
  await expect(region).toHaveAccessibleDescription('Where it runs.');
  await expect(region).toHaveValue('');
  await submit.click();
  await expect(form(page).getByText('Submitted: nothing yet')).toBeVisible();
  await expect(region).toBeFocused();
  await region.selectOption('Frankfurt');
  await submit.click();
  await expect(form(page).getByText('Submitted: nothing yet')).toBeVisible();
  await page.getByRole('radio', { name: 'Your team' }).check();
  await submit.click();
  await expect(form(page).getByText('Submitted: region=fra&size=s-2&access=team')).toBeVisible();
  await form(page).getByRole('button', { name: 'Start over' }).click();
  await expect(form(page).getByRole('radio', { checked: true })).toHaveCount(0);
});

test('RadioGroup is one group with one tab stop, arrow keys choose, and a disabled option is passed over', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A keyboard path.');
  const group = page.getByRole('radiogroup', { name: 'Who can sign in' });
  await expect(group).toHaveAccessibleDescription('You can change it later.');
  await expect(group.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(group.getByRole('radio', { name: 'Your team' })).toHaveAccessibleDescription('12 people.');
  await page.getByRole('combobox', { name: 'Size' }).focus();
  await page.keyboard.press('Tab');
  await expect(group.getByRole('radio', { name: 'Only you' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(group.getByRole('radio', { name: 'Your team' })).toBeChecked();
  await page.keyboard.press('ArrowDown');
  await expect(group.getByRole('radio', { name: 'Only you' })).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(form(page).getByRole('button', { name: 'Create host' })).toBeFocused();
});

test('RadioGroup’s error marks the group invalid and describes it after the hint', async ({ page }) => {
  await page.getByRole('button', { name: 'Fail the group' }).click();
  const group = page.getByRole('radiogroup', { name: 'Who can sign in' });
  await expect(group).toHaveAttribute('aria-invalid', 'true');
  await expect(group).toHaveAccessibleDescription('You can change it later. Choose who can sign in.');
});

test('Dialog names and describes itself, and its action submits the form in its body and returns focus', async ({ page, isMobile }) => {
  const trigger = page.getByRole('button', { name: 'Rename' });
  await (isMobile ? trigger.tap() : trigger.click());
  const dialog = page.getByRole('dialog', { name: 'Rename the host' });
  await expect(dialog).toHaveAccessibleDescription('Links to the old name keep working.');
  // By touch the title takes focus, so the phone's keyboard doesn't cover the sheet.
  await expect(isMobile ? dialog.getByRole('heading') : dialog.getByRole('textbox', { name: 'Name' })).toBeFocused();
  await dialog.getByRole('textbox', { name: 'Name' }).fill('edge-2');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Renamed to: edge-2')).toBeVisible();
  await expect(trigger).toBeFocused();
});

test('Escape, Close and Cancel close a Dialog, and a press outside does unless it’s told to stay', async ({ page, isMobile }) => {
  const rename = page.getByRole('dialog', { name: 'Rename the host' });
  const open = async (name: string) => page.getByRole('button', { name }).click();
  for (const close of [() => rename.getByRole('button', { name: 'Close' }).click(), () => rename.getByRole('button', { name: 'Cancel' }).click(), () => page.keyboard.press('Escape')]) {
    await open('Rename');
    await expect(rename).toBeVisible();
    await expect(rename.locator(':focus')).toHaveCount(1);
    await close();
    await expect(rename).toHaveCount(0);
  }
  await open('Rename');
  await expect(rename.locator(':focus')).toHaveCount(1);
  await page.mouse.click(5, 5);
  await expect(rename).toBeVisible();
  await rename.getByRole('button', { name: 'Close' }).click();
  await expect(rename).toHaveCount(0);
  await open('Read the terms');
  const terms = page.getByRole('dialog', { name: 'Terms' });
  await expect(terms.locator(':focus')).toHaveCount(1);
  await (isMobile ? page.touchscreen.tap(5, 5) : page.mouse.click(5, 5));
  await expect(terms).toHaveCount(0);
});

test('a long Dialog scrolls its body, which takes focus, and keeps its title and actions in view', async ({ page }) => {
  await page.getByRole('button', { name: 'Read the terms' }).click();
  const dialog = page.getByRole('dialog', { name: 'Terms' });
  const body = dialog.getByRole('region', { name: 'Terms' });
  await expect(body).toHaveAttribute('tabindex', '0');
  await body.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(dialog.getByText('Term 40.')).toBeInViewport();
  await expect(dialog.getByRole('heading', { name: 'Terms' })).toBeInViewport({ ratio: 1 });
  await expect(dialog.getByRole('button', { name: 'Done' })).toBeInViewport({ ratio: 1 });
});

test('Notice is read when it appears and when its words change, and its buttons work', async ({ page }) => {
  await page.evaluate(() => {
    const said: string[] = [];
    (window as unknown as { said: string[] }).said = said;
    new MutationObserver((records) => {
      for (const r of records) for (const n of r.addedNodes) if ((r.target as Element).closest?.('[data-live-announcer]')) said.push(n.textContent ?? '');
    }).observe(document.body, { childList: true, subtree: true });
  });
  const said = () => page.evaluate(() => (window as unknown as { said: string[] }).said.filter(Boolean));
  const area = page.getByRole('region', { name: 'Notices' });
  await area.getByRole('button', { name: 'Archive one' }).click();
  await expect.poll(said).toContain('1 archived Undo');
  await area.getByRole('button', { name: 'Archive one' }).click();
  await expect.poll(said).toContain('2 archived Undo');
  await area.getByRole('button', { name: 'Dismiss' }).click();
  await expect(area.getByText('archived')).toHaveCount(0);
});

test('a plain toast leaves by itself; one with an action or a critical tone stays', async ({ page }) => {
  await page.clock.install();
  await page.getByRole('button', { name: 'Toast', exact: true }).click();
  await page.getByRole('button', { name: 'Toast with Undo' }).click();
  await page.getByRole('button', { name: 'Critical toast' }).click();
  await page.mouse.move(0, 0);
  await expect(toasts(page).getByText('Report exported')).toBeVisible();
  await page.clock.runFor(5000);
  await expect(toasts(page).getByText('Report exported')).toBeVisible();
  await page.clock.runFor(2000);
  await expect(toasts(page).getByText('Report exported')).toHaveCount(0);
  await page.clock.runFor(60_000);
  await expect(toasts(page).getByText('Host removed')).toBeVisible();
  await expect(toasts(page).getByText('The backup failed')).toBeVisible();
});

test('a toast’s action runs once and closes it, Dismiss closes one, and so does the function that showing it returned', async ({ page }) => {
  await page.getByRole('button', { name: 'Toast with Undo' }).click();
  await toasts(page).getByRole('button', { name: 'Undo' }).click();
  await expect(toasts(page).getByText('Host removed')).toHaveCount(0);
  await expect(page.getByText('Undone: 1')).toBeVisible();
  await page.getByRole('button', { name: 'Critical toast' }).click();
  await toasts(page).getByRole('button', { name: 'Dismiss' }).click();
  await expect(toasts(page).getByText('The backup failed')).toHaveCount(0);
  await page.getByRole('button', { name: 'Start upload' }).click();
  await expect(toasts(page).getByText('Uploading')).toBeVisible();
  await page.getByRole('button', { name: 'End upload' }).click();
  await expect(toasts(page).getByText('Uploading')).toHaveCount(0);
});

test('three toasts show at once, and an older one returns when a newer one closes', async ({ page }) => {
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Lasting toast' }).click();
  await expect(toasts(page).getByText(/^Job/)).toHaveCount(4);
  await expect(toasts(page).getByText('Job 1 done')).toBeHidden();
  await expect(toasts(page).getByText('Job 2 done')).toBeVisible();
  await toasts(page).getByRole('dialog', { name: 'Job 4 done' }).getByRole('button', { name: 'Dismiss' }).click();
  await expect(toasts(page).getByText('Job 1 done')).toBeVisible();
});

test('F6 moves focus to the toasts, and closing the last one puts it back', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A keyboard path.');
  const opener = page.getByRole('button', { name: 'Critical toast' });
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(toasts(page).getByText('The backup failed')).toBeVisible();
  await page.keyboard.press('F6');
  await expect(toasts(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(toasts(page).getByRole('button', { name: 'Dismiss' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(opener).toBeFocused();
});

test('a toast over an open Dialog can be pressed, and the Dialog stays open', async ({ page }) => {
  await page.getByRole('button', { name: 'Dialog with a toast' }).click();
  const dialog = page.getByRole('dialog', { name: 'Copy the link' });
  await dialog.getByRole('button', { name: 'Copy' }).click();
  await expect(toasts(page).getByText('Link copied')).toBeVisible();
  await toasts(page).getByRole('button', { name: 'Dismiss' }).click();
  await expect(toasts(page).getByText('Link copied')).toHaveCount(0);
  await expect(dialog).toBeVisible();
});
