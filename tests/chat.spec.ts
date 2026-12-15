import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { parseMarkdown } from '../registry/lede/blocks/chat-markdown';

// Chat on its guide page, answering from the script in src/data/chat-script.ts: replies stream Markdown, reasoning and
// tool steps, a step waits for Allow or Deny, a reply fails once, and the composer's keys, focus and scrolling hold.
const chat = (page: Page) => page.locator('.docs-chat-demo');
const field = (page: Page) => chat(page).getByRole('textbox', { name: 'Message' });
const status = (page: Page) => chat(page).locator('.ld-chat');
const done = (page: Page) => expect(status(page)).toHaveAttribute('data-status', 'ready', { timeout: 20_000 });
const conversation = (page: Page) => chat(page).getByRole('region', { name: 'Conversation' });
const ask = async (page: Page, text: string) => { await field(page).fill(text); await field(page).press('Enter'); };
/** The polite line that says how the reply stands, read by assistive tech. */
const said = (page: Page) => chat(page).locator('.ld-chat-foot > p[role="status"]').first();

test.describe('Chat', () => {
  test('a reply shows its reasoning, its tool steps and Markdown, and the status line reads its first sentence', async ({ page }) => {
    await page.goto('/blocks/chat?speed=0');
    await chat(page).getByRole('button', { name: 'How’s my week?' }).click();
    await done(page);
    const reply = conversation(page).getByRole('article', { name: 'Daybook' });
    await expect(reply.getByRole('button', { name: /^(Thought for|Reasoning)/ })).toHaveAttribute('aria-expanded', 'false');
    await expect(reply.getByRole('button', { name: /^Get calendar.*Done$/ })).toBeVisible();
    await expect(reply.getByRole('table')).toContainText('Venue walkthrough');
    await expect(reply.getByRole('list').last().getByRole('listitem')).toHaveCount(2);
    await expect(reply.locator('strong', { hasText: '4 meetings' })).toBeVisible();
    await expect(said(page)).toHaveText('Daybook replied: You have 4 meetings left this week, and Thursday afternoon is the busiest stretch.');
    await expect(field(page)).toBeFocused();
    // A step opens to its input and output.
    await reply.getByRole('button', { name: /^Get calendar/ }).click();
    await expect(reply.getByText('"busiest": "Thursday afternoon"')).toBeVisible();
  });

  test('a step that waits asks with Allow and Deny, and focus moves to the step once answered', async ({ page }) => {
    await page.goto('/blocks/chat?speed=0');
    await ask(page, 'Archive my old newsletters');
    const allow = chat(page).getByRole('button', { name: 'Allow Archive messages: 14 newsletters older than a week' });
    await expect(allow).toBeVisible();
    await expect(said(page)).toHaveText('Allow Archive messages: 14 newsletters older than a week?');
    await expect(chat(page).getByRole('button', { name: /^Copy/ })).toHaveCount(0);
    await allow.click();
    const step = chat(page).getByRole('button', { name: /^Archive messages 14 newsletters older than a week/ });
    await expect(step).toBeFocused();
    await done(page);
    await expect(step).toHaveAccessibleName(/Done$/);
    await expect(conversation(page)).toContainText('I archived 14 newsletters');

    await ask(page, 'Archive my old newsletters');
    await chat(page).getByRole('button', { name: /^Deny Archive messages/ }).click();
    await done(page);
    await expect(conversation(page).getByRole('article').last()).toContainText('Okay, I left all 14 where they are.');
    await expect(conversation(page).getByRole('article').last().getByRole('button', { name: /^Archive messages/ })).toHaveAccessibleName(/Denied$/);
  });

  test('a reply that fails says why and answers on Try again', async ({ page }) => {
    await page.goto('/blocks/chat?speed=0');
    await chat(page).getByRole('button', { name: 'Fail once' }).click();
    await expect(status(page)).toHaveAttribute('data-status', 'error');
    await expect(chat(page)).toContainText('The reply failed: The connection dropped partway through the reply.');
    await expect(said(page)).toHaveText('The reply failed: The connection dropped partway through the reply.');
    await chat(page).getByRole('button', { name: 'Try again' }).click();
    await done(page);
    await expect(chat(page).getByRole('button', { name: 'Try again' })).toHaveCount(0);
    await expect(conversation(page)).toContainText('Try again answers it in full.');
    await expect(field(page)).toBeFocused();
  });

  test('Enter sends, Shift+Enter starts a line, and Enter while an input method composes does neither', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard');
    await page.goto('/blocks/chat?speed=0');
    await field(page).fill('How do I');
    await field(page).press('Shift+Enter');
    await field(page).pressSequentially('install the chat?');
    await expect(field(page)).toHaveValue('How do I\ninstall the chat?');
    await field(page).evaluate((el) => {
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true }));
    });
    await expect(conversation(page).getByRole('article')).toHaveCount(0);
    await field(page).press('Enter');
    await done(page);
    await expect(field(page)).toHaveValue('');
    await expect(conversation(page).getByRole('code').first()).toContainText('npx shadcn@latest add @lede/chat');
  });

  test('while a reply streams Send is Stop, and Escape stops it', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard');
    await page.goto('/blocks/chat');
    await ask(page, 'How do I install the chat?');
    const stop = chat(page).getByRole('button', { name: 'Stop' });
    await expect(stop).toBeVisible();
    await expect(said(page)).toHaveText('Daybook is replying.');
    await expect(conversation(page).getByRole('article', { name: 'Daybook' })).toContainText('Add the registry');
    await field(page).press('Escape');
    await done(page);
    await expect(chat(page).getByRole('button', { name: 'Send' })).toBeVisible();
    await expect(conversation(page)).toContainText('You stopped this reply.');
    await expect(said(page)).toHaveText('You stopped this reply.');
    await expect(field(page)).toBeFocused();
  });

  test('a message sent while a reply streams waits for it, says so, and Escape cancels it before it stops the reply', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard');
    await page.goto('/blocks/chat');
    await ask(page, 'How do I install the chat?');
    await expect(chat(page).getByRole('button', { name: 'Stop' })).toBeVisible();
    await ask(page, 'How’s my week?');
    await expect(field(page)).toHaveValue('');
    const note = chat(page).locator('.ld-chat-note');
    await expect(note).toHaveText('Next, once this reply ends: “How’s my week?”.');
    await ask(page, 'thanks!');
    await expect(note).toHaveText('Next, once this reply ends: “thanks!”, in place of “How’s my week?”.');
    await field(page).press('Escape');
    await expect(note).toHaveText('You canceled “thanks!”.');
    await expect(chat(page).getByRole('button', { name: 'Stop' })).toBeVisible();
    // With text in the field, Send sits beside Stop, and a press holds the message as Enter does.
    await field(page).fill('How’s my week?');
    await chat(page).getByRole('button', { name: 'Send', exact: true }).click();
    await expect(field(page)).toBeFocused();
    await expect(note).toHaveText('Next, once this reply ends: “How’s my week?”.');
    await done(page);
    await expect(conversation(page).getByRole('article', { name: 'You' })).toHaveCount(2);
    await expect(conversation(page).getByRole('article', { name: 'You' }).last()).toContainText('How’s my week?');
  });

  test('Escape in the composer stays in the chat, with nothing to back out of', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard');
    await page.goto('/blocks/chat?speed=0');
    await field(page).fill('draft');
    await field(page).focus();
    await field(page).press('Escape');
    await field(page).press('Escape');
    await expect(page).toHaveURL(/\/blocks\/chat/);
    await expect(field(page)).toBeFocused();
  });

  test('a step left waiting when the person asks something else reads Not answered, with no Allow or Deny', async ({ page }) => {
    await page.goto('/blocks/chat?speed=0');
    await ask(page, 'Archive my old newsletters');
    await expect(chat(page).getByRole('button', { name: /^Allow / })).toBeVisible();
    await ask(page, 'How’s my week?');
    await done(page);
    await expect(chat(page).getByRole('button', { name: /^(Allow|Deny) / })).toHaveCount(0);
    const first = conversation(page).getByRole('article', { name: 'Daybook' }).first();
    await expect(first.getByRole('button', { name: /^Archive messages.*Not answered$/ })).toBeVisible();
    await expect(first.getByRole('button', { name: /^Copy/ })).toBeVisible();
  });

  test('Edit puts a message back in the composer, and sending replaces it and what followed', async ({ page }) => {
    await page.goto('/blocks/chat?speed=0');
    await ask(page, 'How do I install the chat?');
    await done(page);
    await chat(page).getByRole('button', { name: 'Edit “How do I install the chat?”' }).click();
    await expect(field(page)).toHaveValue('How do I install the chat?');
    await expect(field(page)).toBeFocused();
    await field(page).fill('How’s my week?');
    await field(page).press('Enter');
    await done(page);
    await expect(conversation(page).getByRole('article')).toHaveCount(2);
    await expect(conversation(page).getByRole('article').first()).toContainText('How’s my week?');
  });

  test('a new question moves to the top while its reply streams, and Jump to latest comes back after a scroll', async ({ page }) => {
    await page.goto('/blocks/chat?speed=0');
    await ask(page, 'How’s my week?');
    await done(page);
    await ask(page, 'How do I install the chat?');
    await done(page);
    const view = conversation(page);
    const question = view.getByRole('article', { name: 'You' }).last();
    const top = async () => (await question.boundingBox())!.y - (await view.boundingBox())!.y;
    expect(await top()).toBeLessThan(40);
    await view.evaluate((el) => el.scrollBy(0, -400));
    await view.dispatchEvent('wheel');
    const latest = chat(page).getByRole('button', { name: 'Jump to latest' });
    await expect(latest).toBeVisible();
    await latest.click();
    await expect(latest).toBeHidden();
    await expect(field(page)).toBeFocused();
  });

  test('a conversation with every part passes axe', async ({ page }) => {
    await page.goto('/blocks/chat?speed=0');
    await chat(page).getByRole('button', { name: 'How’s my week?' }).click();
    await done(page);
    await conversation(page).getByRole('button', { name: /^(Thought for|Reasoning)/ }).click();
    await ask(page, 'Archive my old newsletters');
    await expect(chat(page).getByRole('button', { name: /^Allow / })).toBeVisible();
    const results = await new AxeBuilder({ page }).include('.docs-chat-demo').analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  });
});

test.describe('Chat full demo', () => {
  test('the chat fills the window under its header, the page itself never scrolls, and suggestions stay after a reply', async ({ page }) => {
    await page.goto('/blocks/chat/demo?speed=0');
    const demo = page.locator('.docs-chat-full');
    await expect(page.getByRole('heading', { level: 1, name: 'Chat demo' })).toBeFocused();
    await demo.getByRole('button', { name: 'How’s my week?' }).click();
    await expect(demo.locator('.ld-chat')).toHaveAttribute('data-status', 'ready', { timeout: 20_000 });
    await expect(demo.getByRole('region', { name: 'Conversation' }).getByRole('article', { name: 'Daybook' }).getByRole('table')).toContainText('Venue walkthrough');
    await expect(demo.getByRole('button', { name: 'Archive my old newsletters' })).toBeVisible();
    const fit = await page.evaluate(() => {
      const foot = document.querySelector('.docs-chat-full .ld-chat-foot')!.getBoundingClientRect();
      return { pageScrolls: document.documentElement.scrollHeight > innerHeight + 1, gap: Math.round(innerHeight - foot.bottom) };
    });
    expect(fit).toEqual({ pageScrolls: false, gap: 0 });
    // Escape anywhere in the chat keeps the page, and the conversation with it.
    await demo.getByRole('region', { name: 'Conversation' }).focus();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/blocks\/chat\/demo/);
  });

  test('the Blocks page shows a chat with an exchange in it, which answers a new question', async ({ page }) => {
    await page.goto('/blocks');
    const preview = page.locator('.docs-chat-preview');
    await expect(preview.getByRole('article', { name: 'Daybook' })).toContainText('4 meetings');
    await preview.getByRole('textbox', { name: 'Message' }).fill('How do I install the chat?');
    await preview.getByRole('textbox', { name: 'Message' }).press('Enter');
    await expect(preview.getByRole('article', { name: 'Daybook' }).last()).toContainText('npx shadcn@latest add @lede/chat', { timeout: 20_000 });
    await expect(page.getByRole('link', { name: 'Open the full demo' })).toHaveAttribute('href', '/blocks/chat/demo');
  });
});

// Markdown as models write it, the cases that once hung the parser or drew the wrong block.
test.describe('ChatMarkdown', () => {
  test('reads what models write, and text that is still arriving', () => {
    const kinds = (md: string) => parseMarkdown(md).map((b) => b.kind);
    expect(kinds('- a\n\n  - b')).toEqual(['list', 'list']);
    expect(kinds('Steps:\n  - one\n  - two')).toEqual(['paragraph', 'list']);
    expect(parseMarkdown('- a\n  - nested\n- b')).toEqual([{ kind: 'list', ordered: false, start: 1, items: [['a', '- nested'], ['b']] }]);
    expect(kinds('```bash```\nhello\n\nmore')).toEqual(['paragraph', 'paragraph']);
    expect(parseMarkdown('```js\nx\n```js\ny\n```')[0]).toMatchObject({ kind: 'code', text: 'x\n```js\ny', open: false });
    expect(parseMarkdown('```ts\nconst a = 1;')[0]).toMatchObject({ kind: 'code', lang: 'ts', open: true });
    expect(kinds('Here are the results:\n| a | b |\n|---|---|\n| 1 | 2 |')).toEqual(['paragraph', 'table']);
    expect(parseMarkdown('## Using C#')[0]).toMatchObject({ kind: 'heading', text: 'Using C#' });
    expect(parseMarkdown('## Title ##')[0]).toMatchObject({ kind: 'heading', text: 'Title' });
    expect(parseMarkdown('3. three\n4. four')[0]).toMatchObject({ kind: 'list', ordered: true, start: 3 });
  });
});
