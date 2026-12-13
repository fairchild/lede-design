import { expect, test } from '@playwright/test';
import { parseAnsi } from '../registry/lede/code-block';

// CodeBlock on the Components page: ANSI colors as tokens, a scroll area named once it overflows, and `follow`.
test('ANSI codes become styled runs, and every other escape is dropped with its text kept', () => {
  expect(parseAnsi('\x1b[31mred\x1b[0m plain \x1b[1;92mbold green\x1b[22m green\x1b[39m')).toEqual([
    { text: 'red', color: 'red' },
    { text: ' plain ' },
    { text: 'bold green', color: 'green', bold: true },
    { text: ' green', color: 'green' },
  ]);
  expect(parseAnsi('\x1b[38;5;208morange\x1b[0m \x1b[2K\x1b]8;;https://x.test\x07link\x1b]8;;\x07')).toEqual([{ text: 'orange link' }]);
  expect(parseAnsi('\x1b[44;37mon blue\x1b[m')).toEqual([{ text: 'on blue', color: 'white' }]);
});

test('a log shows ANSI colors as tokens, and follows its end as lines arrive', async ({ page }) => {
  await page.goto('/components');
  const block = page.locator('#c-code').locator('..').locator('.ld-code');
  await expect(block.locator('figcaption')).toHaveText('Deploy log');
  const ok = block.locator('.ld-ansi-green');
  await expect(ok).toHaveText('✓');
  const [green, success] = await ok.evaluate((el) => [getComputedStyle(el).color, getComputedStyle(document.documentElement).getPropertyValue('--success')]);
  expect(green).toBe(await page.evaluate((c) => { const s = document.createElement('i'); s.style.color = c; document.body.append(s); const v = getComputedStyle(s).color; s.remove(); return v; }, success.trim()));
  // Escape codes never show as text.
  await expect(block.locator('pre')).not.toContainText('[');
  const add = page.getByRole('button', { name: 'Add a log line' });
  for (let i = 0; i < 3; i++) await add.click();
  const scroller = page.getByRole('region', { name: 'Deploy log' });
  await expect(scroller).toBeVisible();
  await expect(scroller).toHaveAttribute('tabindex', '0');
  await expect.poll(() => scroller.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight)).toBeLessThan(2);
  // Scrolled up, the reader keeps their place as a line arrives.
  await scroller.evaluate((el) => { el.scrollTop = 0; el.dispatchEvent(new Event('scroll')); });
  await add.click();
  await expect(scroller).toContainText('Traffic stays on v41');
  expect(await scroller.evaluate((el) => el.scrollTop)).toBe(0);
});

test('a block that fits is no region and takes no tab stop', async ({ page }) => {
  await page.goto('/components');
  await page.getByRole('button', { name: 'Start over' }).click();
  const pre = page.locator('#c-code').locator('..').locator('.ld-code-pre');
  await expect(pre).not.toHaveAttribute('tabindex');
  await expect(pre).not.toHaveAttribute('role');
});

// Copy: CodeBlock's button, on the Components page, and its fallback where the page may not write the clipboard.
test('the copy button shows on hover and focus, and copies the text without escape codes', async ({ page, context, isMobile }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/components');
  const block = page.locator('#c-code').locator('..').locator('.ld-code');
  const copy = block.locator('.ld-code-copy');
  await expect(copy).toHaveAccessibleName('Copy Deploy log');
  await expect(block).toHaveAttribute('data-copy', 'on');
  // A phone has no hover, so its button always shows.
  if (!isMobile) {
    await page.mouse.move(0, 0);
    await expect(copy).toHaveCSS('opacity', '0');
    await block.hover();
    await expect(copy).toHaveCSS('opacity', '1');
    await page.mouse.move(0, 0);
    await copy.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(copy).toBeFocused();
    await expect(copy).toHaveCSS('opacity', '1');
  } else {
    await expect(copy).toHaveCSS('opacity', '1');
  }
  await copy.click();
  await expect(block.getByRole('status')).toHaveText('Copied');
  await expect(copy).toHaveAttribute('data-state', 'copied');
  // Its name starts with the words it shows, so a voice command that says them reaches it.
  await expect(copy).toHaveAccessibleName('Copied Deploy log');
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('9:41:07 ✓ Image pushed');
  expect(text).not.toContain('\x1b');
  // It turns back into a copy button.
  await expect(copy).not.toHaveAttribute('data-state', { timeout: 4000 });
  await expect(block.getByRole('status')).toHaveText('');
  await expect(copy).toHaveAccessibleName('Copy Deploy log');
});

test('where the page may not write the clipboard, the copy button selects the code and names the keys', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')) } });
    document.execCommand = () => false;
  });
  await page.goto('/components');
  const block = page.locator('#c-code').locator('..').locator('.ld-code');
  await block.getByRole('button', { name: 'Copy Deploy log' }).click();
  await expect(block.getByRole('status')).toHaveText(/^(Press (⌘C|Ctrl\+C)|Selected)$/);
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(await block.locator('pre').textContent());
});

test('docs code examples copy their code', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/integrations');
  await page.getByRole('button', { name: 'Copy Instructions for Claude' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^When I ask for a web page/);
});
