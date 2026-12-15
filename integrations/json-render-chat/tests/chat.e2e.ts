import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const composer = (page: Page) => page.getByRole('textbox', { name: 'Message' });
const turns = (page: Page) => page.getByRole('region', { name: 'Conversation' }).locator('article.ld-chat-msg');
const conversation = (page: Page) => page.getByRole('region', { name: 'Conversation' });
/** The polite line that says how the reply stands. */
const said = (page: Page) => page.locator('.ld-chat-foot > p[role="status"]').first();
const focusIn = (page: Page) => page.evaluate(() => document.activeElement?.tagName.toLowerCase());

async function ask(page: Page, text: string) {
  await composer(page).fill(text);
  await composer(page).press('Enter');
}

// The chat alone, as an app renders it: chat.html draws `<Chat />`. tests/guide.e2e.ts drives the guide around it.
test.beforeEach(async ({ page }) => {
  await page.goto('/chat.html');
});

test('focus starts in the composer, where the person acts next', async ({ page }) => {
  await expect(composer(page)).toBeFocused();
});

test('a reply reads in order: the question, then the answer’s text, then its screen, with focus left in the composer', async ({ page }) => {
  await ask(page, 'How’s my week?');
  const [question, answer] = [turns(page).nth(0), turns(page).nth(1)];
  await expect(question.getByRole('heading', { level: 2 })).toContainText('You');
  await expect(answer.getByRole('heading', { level: 3, name: 'Your week' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden();
  await expect(answer.getByRole('list').filter({ hasText: 'Venue review' }).getByRole('listitem')).toHaveCount(3);
  await expect(answer.locator('.ld-field-label', { hasText: 'Period' })).toBeVisible();
  const order = await answer.evaluate((el) => [...el.querySelectorAll('.ld-chat-md, .jrc-screen')].map((part) => part.classList[0]));
  expect(order).toEqual(['ld-chat-md', 'jrc-screen']);
  await expect(composer(page)).toBeFocused();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('an action on the screen says what it did', async ({ page }) => {
  await ask(page, 'What’s in my inbox?');
  await page.getByRole('button', { name: 'More actions for Grace Hopper' }).click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  await expect(turns(page).nth(1).getByRole('list', { name: 'What you did here' })).toHaveText('You archived Grace Hopper.');
});

/** The reply's screen, once its stream has ended. */
async function screenOf(page: Page, prompt: string, turn = 1) {
  await ask(page, prompt);
  await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden({ timeout: 15_000 });
  return turns(page).nth(turn).locator('.jrc-screen');
}

test('a row opens its item in place: the detail’s title takes focus, and Back returns to the row', async ({ page }) => {
  const screen = await screenOf(page, 'What’s in my inbox?');
  const row = screen.locator('.ld-row-target', { hasText: 'Katherine Johnson' });
  await row.press('Enter');
  await expect(screen.getByRole('heading', { level: 3, name: 'Katherine Johnson' })).toBeFocused();
  await expect(screen.getByRole('heading', { level: 3, name: 'Inbox' })).toHaveCount(0);
  await page.keyboard.press('Shift+Tab');
  await expect(screen.getByRole('button', { name: 'Inbox' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(row).toBeFocused();
  await expect(screen.getByRole('heading', { level: 3, name: 'Inbox' })).toBeVisible();
});

test('a Button opens its form in place, and Back by click returns to the Button', async ({ page }) => {
  const screen = await screenOf(page, 'What’s in my inbox?');
  await screen.getByRole('button', { name: 'New message' }).click();
  await expect(screen.getByRole('heading', { level: 3, name: 'New message' })).toBeFocused();
  await screen.getByRole('button', { name: 'Inbox' }).click();
  await expect(screen.getByRole('button', { name: 'New message' })).toBeFocused();
});

test('Escape backs out of the open detail one layer per press, and only in the screen that holds focus', async ({ page }) => {
  const first = await screenOf(page, 'How’s my week?');
  const second = await screenOf(page, 'How’s my week?', 3);
  for (const screen of [second, first]) await screen.getByRole('button', { name: /Venue review/ }).click();
  await expect(first.getByRole('heading', { level: 3, name: 'Venue review' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(first.getByRole('button', { name: /Venue review/ })).toBeFocused();
  await expect(second.getByRole('heading', { level: 3, name: 'Venue review' })).toBeVisible();
  // Back in the list, a second Escape has nothing in the screen to back out of, and the other reply keeps its detail.
  await page.keyboard.press('Escape');
  await expect(first.getByRole('button', { name: /Venue review/ })).toBeFocused();
  await expect(second.getByRole('heading', { level: 3, name: 'Venue review' })).toBeVisible();
  await composer(page).focus();
  await page.keyboard.press('Escape');
  await expect(second.getByRole('heading', { level: 3, name: 'Venue review' })).toBeVisible();
});

for (const prompt of ['What’s in my inbox?', 'How’s my week?', 'Any projects?']) {
  test(`${prompt}: each row with a chevron, and each Button that opens a View, leads to a detail with Back`, async ({ page }) => {
    const screen = await screenOf(page, prompt);
    const title = await screen.locator('.ld-page-title').innerText();
    const rows = await screen.locator('.ld-row:has(.ld-row-chevron) .ld-row-target').count();
    const opens = [...Array(rows).keys()].map((i) => screen.locator('.ld-row:has(.ld-row-chevron) .ld-row-target').nth(i));
    if (prompt !== 'How’s my week?') opens.push(screen.getByRole('button', { name: /New/ }));
    expect(opens.length).toBeGreaterThan(0);
    for (const open of opens) {
      const name = (await open.innerText()).split('\n')[0]!;
      await open.click();
      await expect(screen.locator('.ld-page-title')).toBeFocused();
      await expect(screen.locator('.ld-page-title')).not.toHaveText(title);
      await screen.getByRole('button', { name: title }).click();
      await expect(page.locator(':focus')).toContainText(name);
    }
    // A row with no View to open draws no chevron and no button.
    await expect(screen.locator('.ld-row:not(:has(.ld-row-chevron)) button.ld-row-target')).toHaveCount(0);
  });
}

for (const how of ['Stop', 'Escape'] as const) {
  test(`${how} ends a streaming reply and leaves focus in the composer`, async ({ page }) => {
    await ask(page, 'How’s my week?');
    await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
    if (how === 'Stop') await page.getByRole('button', { name: 'Stop' }).click();
    else await composer(page).press('Escape');
    await expect(conversation(page).getByText('You stopped this reply.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden();
    await expect(composer(page)).toBeFocused();
  });
}

test('Try again moves focus to the composer at once, and it never falls to <body> while the retry streams', async ({ page }) => {
  await ask(page, 'Fail once');
  await page.getByRole('button', { name: 'Try again' }).focus();
  await page.keyboard.press('Enter');
  const seen = new Set<string | undefined>();
  while (await page.getByRole('button', { name: 'Stop' }).isVisible()) seen.add(await focusIn(page));
  seen.add(await focusIn(page));
  expect([...seen]).toEqual(['textarea']);
  await expect(page.getByRole('button', { name: 'Try again' })).toBeHidden();
});

test('a control reached with Shift+Tab from the composer shows whole, above the composer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await ask(page, 'How’s my week?');
  await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden();
  // The last control above the composer: the suggestions, which stay after the first message.
  const control = page.getByRole('list', { name: 'Suggestions' }).getByRole('button').last();
  // Leave the control half under the conversation's foot edge, where the browser must scroll it into view.
  await control.evaluate((el) => {
    const view = el.closest('.ld-chat-viewport')!;
    view.scrollTop += el.getBoundingClientRect().bottom - view.getBoundingClientRect().bottom + el.getBoundingClientRect().height / 2;
  });
  await composer(page).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(control).toBeFocused();
  const [box, view, foot] = await Promise.all([control.boundingBox(), conversation(page).boundingBox(), page.locator('.ld-chat-foot').boundingBox()]);
  expect(box!.y).toBeGreaterThanOrEqual(view!.y);
  expect(box!.y + box!.height).toBeLessThanOrEqual(Math.min(view!.y + view!.height, foot!.y));
});

test('a reply that fails before it begins says so after the question, outside its bubble', async ({ page }) => {
  await ask(page, 'Am I offline?');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  const question = turns(page).nth(0);
  await expect(question.locator('.ld-chat-bubble')).not.toContainText('failed');
  await expect(question.getByText('This reply failed.')).toBeVisible();
  await expect(page.locator('.ld-chat-failure .ld-status')).toHaveText('The reply failed: The server couldn’t reach the model.');
  await expect(said(page)).toHaveText('The reply failed: The server couldn’t reach the model.');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(turns(page).nth(1)).toContainText('The connection is back.');
  await expect(page.getByText('This reply failed.')).toBeHidden();
  await expect(composer(page)).toBeFocused();
});

for (const [prompt, at] of [['Fail once', 1], ['Am I offline?', 0]] as const) {
  test(`a reply that fails (${prompt}) keeps its mark after the next question, and Try again goes`, async ({ page }) => {
    await ask(page, prompt);
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await ask(page, 'How’s my week?');
    await expect(page.getByRole('heading', { level: 3, name: 'Your week' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden();
    await expect(turns(page).nth(at).getByText('This reply failed.')).toBeVisible();
    await expect(page.getByText('This reply failed.')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Try again' })).toBeHidden();
  });
}

for (const how of ['Enter', 'Send'] as const) {
  test(`${how} while a reply streams holds the message until the reply ends, and says so`, async ({ page }) => {
    await ask(page, 'How’s my week?');
    await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
    await composer(page).fill('Show my tasks');
    if (how === 'Enter') await composer(page).press('Enter');
    else await page.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(composer(page)).toHaveValue('');
    await expect(page.locator('.ld-chat-note')).toHaveText('Next, once this reply ends: “Show my tasks”.');
    await expect(page.getByRole('heading', { level: 3, name: 'Your week' })).toBeVisible();
    await expect(turns(page)).toHaveCount(4);
    await expect(turns(page).nth(2)).toContainText('Show my tasks');
    await expect(composer(page)).toBeFocused();
  });
}

test('Escape cancels a message held for a streaming reply, and the next Escape stops the reply', async ({ page }) => {
  await ask(page, 'How’s my week?');
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
  await ask(page, 'Show my tasks');
  await expect(page.locator('.ld-chat-note')).toHaveText('Next, once this reply ends: “Show my tasks”.');
  await composer(page).press('Escape');
  await expect(page.locator('.ld-chat-note')).toHaveText('You canceled “Show my tasks”.');
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
  await composer(page).press('Escape');
  await expect(conversation(page).getByText('You stopped this reply.')).toBeVisible();
  await expect(turns(page)).toHaveCount(2);
});

test('a form sends only when its fields pass, each failing field shows its error after a press, and the button names it', async ({ page }) => {
  await ask(page, 'Help me sign up');
  const reply = turns(page).nth(1);
  const notes = reply.getByRole('list', { name: 'What you did here' });
  const [name, email] = [reply.getByRole('textbox', { name: 'Name' }), reply.getByRole('textbox', { name: 'Email' })];
  const [needName, needAt] = [reply.getByText('Enter your name.'), reply.getByText('Enter an email address with an @, such as ada@example.com.')];
  await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden();
  await expect(needName).toBeHidden();
  await expect(needAt).toBeHidden();

  await reply.getByRole('button', { name: 'Create account' }).click();
  await expect(name).toBeFocused();
  await expect(needName).toBeVisible();
  await expect(name).toHaveAccessibleDescription(/Enter your name\./);
  await expect(needAt).toBeVisible();

  await name.fill('Ada Lovelace');
  await expect(needName).toBeHidden();
  await email.fill('ada.example.com');
  await expect(needAt).toBeVisible();
  await email.press('Enter');
  await expect(email).toBeFocused();
  await expect(notes).toHaveCount(0);
  await email.fill('ada@example.com');
  await expect(needAt).toBeHidden();
  await email.press('Enter');
  const terms = reply.getByRole('checkbox', { name: /I agree to the terms/ });
  await expect(terms).toBeFocused();
  await expect(reply.getByText('Agree to the terms to continue.')).toBeVisible();
  await terms.check();
  await expect(reply.getByText('Agree to the terms to continue.')).toBeHidden();
  await email.press('Enter');
  await expect(notes).toHaveText('You pressed Create account.');
});

test('a list drawn from state fills in a row at a time as the reply streams', async ({ page }) => {
  await ask(page, 'Show my tasks');
  const rows = turns(page).nth(1).getByRole('list').filter({ hasText: 'Draft the venue brief' }).getByRole('listitem');
  const seen = new Set<number>();
  while (await page.getByRole('button', { name: 'Stop' }).isVisible()) seen.add(await rows.count());
  seen.add(await rows.count());
  expect([...seen].filter((n) => n > 0).sort()).toEqual([1, 2, 3]);
});

test('an action holds back while a field it reads fails, focus moves to that field, and an add leaves focus in place', async ({ page }) => {
  await ask(page, 'Show my tasks');
  await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden();
  const reply = turns(page).nth(1);
  const rows = reply.getByRole('list').filter({ hasText: 'Draft the venue brief' }).getByRole('listitem');
  const [task, minutes, add] = [reply.getByRole('textbox', { name: 'Task' }), reply.getByRole('spinbutton', { name: 'Minutes' }), reply.getByRole('button', { name: 'Add task' })];

  await add.click();
  await expect(task).toBeFocused();
  await expect(rows).toHaveCount(3);
  await expect(reply.getByText('Enter what the task is.')).toBeVisible();
  await expect(reply.getByText('Choose a priority.')).toBeVisible();
  await expect(reply.getByRole('group', { name: 'Priority' })).toHaveAccessibleDescription('Choose a priority.');
  expect((await new AxeBuilder({ page }).include('.jrc-screen').analyze()).violations).toEqual([]);

  await task.fill('Call the florist');
  await minutes.fill('500');
  await minutes.press('Enter');
  await expect(minutes).toBeFocused();
  await expect(reply.getByText('Enter minutes from 5 to 240.')).toBeVisible();
  await minutes.fill('20');
  await minutes.press('Enter');
  await expect(reply.getByRole('radio', { name: 'Low' })).toBeFocused();
  await expect(rows).toHaveCount(3);

  await expect(reply.getByText('Choose a priority.')).toBeVisible();
  await reply.getByRole('radio', { name: 'High' }).check();
  await expect(reply.getByText('Choose a priority.')).toBeHidden();
  await add.click();
  await expect(rows).toHaveCount(4);
  await expect(rows.last()).toContainText('Call the florist');
  await expect(rows.last()).toContainText('20 min');
  await expect(add).toBeFocused();
  await expect(task).toHaveValue('');
  await expect(reply.getByText('Enter what the task is.')).toBeHidden();
});

test('a screen takes typing and presses while the rest of it streams in, and keeps them', async ({ page }) => {
  await ask(page, 'Show my tasks');
  const reply = turns(page).nth(1);
  const rows = reply.getByRole('list').filter({ hasText: 'Draft the venue brief' }).getByRole('listitem');
  const high = reply.getByRole('radio', { name: 'High' });
  await high.check();
  await reply.getByRole('textbox', { name: 'Task' }).fill('Call the florist');
  // The draft's state streams after the rows, so with a row still to come these acted before it arrived.
  expect(await rows.count()).toBeLessThan(3);
  await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden();
  await expect(rows).toHaveCount(3);
  await expect(high).toBeChecked();
  await expect(reply.getByRole('textbox', { name: 'Task' })).toHaveValue('Call the florist');
});

test('a checkbox’s long label wraps beside the box, at a phone’s width and 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 32 } });
  await page.reload();
  await ask(page, 'Help me sign up');
  await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden();
  const label = turns(page).nth(1).locator('label', { has: page.getByRole('checkbox') });
  const lines = await label.evaluate((el) => {
    const box = el.querySelector('input')!.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(el.querySelector('input')!.parentElement!.nextElementSibling ?? el);
    return { right: box.right, lefts: [...range.getClientRects()].map((r) => r.left) };
  });
  expect(lines.lefts.length).toBeGreaterThan(1);
  expect(Math.min(...lines.lefts)).toBeGreaterThanOrEqual(lines.right);
});

test('the conversation follows a reply only while it streams, and a scroll the person makes keeps their place', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  const top = () => conversation(page).evaluate((el) => el.scrollTop);
  await ask(page, 'How’s my week?');
  await ask(page, 'Show my tasks');
  await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden({ timeout: 15_000 });
  await ask(page, 'What’s in my inbox?');
  await expect.poll(top).toBeGreaterThan(0);
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
  // The person's own scroll, by wheel, stops the follow until the next question.
  await conversation(page).hover();
  await page.mouse.wheel(0, -100_000);
  await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden({ timeout: 15_000 });
  expect(await top()).toBeLessThan(5);
  await expect(page.getByRole('button', { name: 'Jump to latest' })).toBeVisible();
  await conversation(page).evaluate((el) => el.scrollTo(0, 120));
  await composer(page).pressSequentially('ok');
  expect(await top()).toBe(120);
  expect(await page.evaluate(() => scrollY), 'the page itself never scrolls').toBe(0);
});

test('an edited question that failed before its reply began loses its mark once the new reply comes', async ({ page }) => {
  await ask(page, 'Am I offline?');
  await expect(turns(page).nth(0).getByText('This reply failed.')).toBeVisible();
  await page.getByRole('button', { name: 'Edit “Am I offline?”' }).click();
  await composer(page).fill('How’s my week?');
  await composer(page).press('Enter');
  await expect(page.getByRole('heading', { level: 3, name: 'Your week' })).toBeVisible();
  await expect(conversation(page).getByText('This reply failed.')).toHaveCount(0);
  await expect(turns(page)).toHaveCount(2);
});

test('a suggestion pressed while editing asks a new question and leaves the edited one as it was', async ({ page }) => {
  await ask(page, 'How’s my week?');
  await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Edit “How’s my week?”' }).click();
  await page.getByRole('list', { name: 'Suggestions' }).getByRole('button', { name: 'Show my tasks' }).click();
  await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden({ timeout: 15_000 });
  await expect(turns(page)).toHaveCount(4);
  await expect(turns(page).nth(0)).toContainText('How’s my week?');
  await expect(turns(page).nth(2)).toContainText('Show my tasks');
});
