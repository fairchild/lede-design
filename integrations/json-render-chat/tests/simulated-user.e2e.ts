import { expect, test, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// A simulated user: a person who uses the chat in no set order. Each run is a walk of seeded random steps, the way
// people really use a chat: they ask, ask again before the reply ends, stop it, press Escape, retry, edit, scroll
// away, tab around, and use the screens that replies bring while more streams in. After every step the chat must
// still hold together: no error in the console, focus never on <body>, a composer that works, Stop only while a reply
// streams, messages in an order that makes sense and status lines that say one of the things they can say. Every few
// steps and at the end axe checks the page, and at the end the chat has to answer one more question.
//
// The seeds are fixed, so a failure reproduces: its message lists the steps taken. `SIM_SEEDS=7,8,9` picks seeds,
// `SIM_STEPS=80` walks further, and `SIM_SEEDS=random` explores, printing the seed it chose.

const STEPS = Number(process.env.SIM_STEPS ?? 24);
const SEEDS = process.env.SIM_SEEDS === 'random'
  ? [Math.floor(Math.random() * 2 ** 31)]
  : (process.env.SIM_SEEDS ?? '1,2,3,4').split(',').map(Number);

/** Mulberry32: a small seeded generator, so a walk replays exactly. */
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const QUESTIONS = [
  'How’s my week?', 'Show my tasks', 'What’s in my inbox?', 'Show my notification settings', 'Help me sign up',
  'Any projects?', 'Fail once', 'Am I offline?', 'turn off push', 'What’s the weather?', 'thanks!',
];

const chat = (page: Page) => page.locator('.ld-chat');
// A screen can hold a field named Message too, such as a new message's body, so the composer is found under the conversation.
const composer = (page: Page) => page.locator('.ld-chat-foot').getByRole('textbox', { name: 'Message' });
const conversation = (page: Page) => page.getByRole('region', { name: 'Conversation' });
const turns = (page: Page) => conversation(page).locator('article.ld-chat-msg');
const screens = (page: Page) => conversation(page).locator('.jrc-screen');

/** Brings a control to the middle of the conversation first, as a person scrolls to what they want, so Jump to latest, which floats over the conversation's foot, isn't in the way. */
const press = async (target: Locator) => {
  await target.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await target.click();
};

/** Clicks Stop, or says that the reply ended before the click could land, as happens to a person. A Stop still there that can't be clicked fails. */
const stopReply = async (stop: Locator) => {
  try {
    await stop.click({ timeout: 3000 });
  } catch (error) {
    if (await stop.count()) throw error;
    return 'the reply ended first';
  }
};

/** One thing a person does, with how often they do it. `can` says whether it makes sense now. */
interface Act { name: string; weight: number; can?: (page: Page) => Promise<boolean>; run: (page: Page, pick: <T>(items: T[]) => T) => Promise<string | void> }

const visible = (page: Page, name: string | RegExp, exact = false) => page.getByRole('button', { name, exact }).filter({ visible: true });

const ACTS: Act[] = [
  {
    name: 'ask', weight: 6,
    run: async (page, pick) => {
      const q = pick(QUESTIONS);
      await composer(page).fill(q);
      await composer(page).press('Enter');
      return q;
    },
  },
  {
    name: 'ask by Send', weight: 2,
    run: async (page, pick) => {
      const q = pick(QUESTIONS);
      await composer(page).fill(q);
      await visible(page, 'Send', true).first().click();
      return q;
    },
  },
  {
    name: 'suggestion', weight: 2,
    can: async (page) => (await page.getByRole('list', { name: 'Suggestions' }).getByRole('button').count()) > 0,
    run: async (page, pick) => {
      const buttons = page.getByRole('list', { name: 'Suggestions' }).getByRole('button');
      const n = pick([...Array(await buttons.count()).keys()]);
      const text = await buttons.nth(n).innerText();
      await buttons.nth(n).click();
      return text;
    },
  },
  { name: 'type a draft', weight: 2, run: async (page, pick) => { const t = pick(['and my calendar', 'hmm', 'wait']); await composer(page).fill(t); return t; } },
  { name: 'clear the draft', weight: 1, run: async (page) => { await composer(page).fill(''); } },
  { name: 'Stop', weight: 3, can: (page) => visible(page, 'Stop', true).isVisible(), run: (page) => stopReply(visible(page, 'Stop', true)) },
  { name: 'Escape in the composer', weight: 3, run: async (page) => { await composer(page).press('Escape'); } },
  { name: 'Try again', weight: 3, can: (page) => visible(page, 'Try again', true).isVisible(), run: async (page) => { await visible(page, 'Try again', true).click(); } },
  { name: 'send the held question', weight: 3, can: (page) => visible(page, /^Send “/).isVisible(), run: async (page) => { await visible(page, /^Send “/).click(); } },
  { name: 'Retry', weight: 1, can: (page) => visible(page, /^Retry /).isVisible(), run: async (page) => { await press(visible(page, /^Retry /)); } },
  {
    name: 'edit a question', weight: 1,
    can: async (page) => (await visible(page, /^Edit /).count()) > 0,
    run: async (page, pick) => {
      const edits = visible(page, /^Edit /);
      await press(edits.nth(pick([...Array(await edits.count()).keys()])));
      const q = pick(QUESTIONS);
      await composer(page).fill(q);
      await composer(page).press(pick(['Enter', 'Escape']));
      return q;
    },
  },
  { name: 'Copy', weight: 1, can: async (page) => (await visible(page, /^Copy /).count()) > 0, run: async (page) => { await press(visible(page, /^Copy /).last()); } },
  {
    name: 'scroll up', weight: 3,
    run: async (page, pick) => {
      await conversation(page).hover();
      await page.mouse.wheel(0, -pick([200, 600, 5000]));
    },
  },
  { name: 'scroll down', weight: 1, run: async (page) => { await conversation(page).hover(); await page.mouse.wheel(0, 800); } },
  { name: 'Jump to latest', weight: 2, can: (page) => visible(page, 'Jump to latest').isVisible(), run: async (page) => { await visible(page, 'Jump to latest').click(); } },
  {
    name: 'Tab around', weight: 2,
    run: async (page, pick) => {
      const keys = pick([['Shift+Tab'], ['Shift+Tab', 'Shift+Tab', 'Shift+Tab'], ['Tab'], ['Shift+Tab', 'Tab']]);
      for (const key of keys) await page.keyboard.press(key);
      // Tab past the page's first or last control leaves the page for the browser's own, as it should, and the
      // person clicks back into the composer.
      if (await page.evaluate(() => document.activeElement === document.body)) {
        await composer(page).click();
        return `${keys.join(' ')}, off the page and back`;
      }
      return keys.join(' ');
    },
  },
  {
    name: 'open a row in a screen, then go back', weight: 3,
    can: async (page) => (await screens(page).locator('.ld-row:has(.ld-row-chevron) .ld-row-target').count()) > 0,
    run: async (page, pick) => {
      const rows = screens(page).locator('.ld-row:has(.ld-row-chevron) .ld-row-target');
      const row = rows.nth(pick([...Array(await rows.count()).keys()]));
      const name = (await row.innerText()).split('\n')[0];
      await press(row);
      await page.keyboard.press(pick(['Escape', 'Shift+Tab']));
      return name;
    },
  },
  {
    name: 'flip a switch', weight: 2,
    can: async (page) => (await screens(page).getByRole('switch').count()) > 0,
    run: async (page, pick) => {
      const switches = screens(page).getByRole('switch');
      const s = switches.nth(pick([...Array(await switches.count()).keys()]));
      await press(s);
      return (await s.getAttribute('aria-label')) ?? undefined;
    },
  },
  {
    name: 'type in a screen', weight: 2,
    can: async (page) => (await screens(page).getByRole('textbox').count()) > 0,
    run: async (page, pick) => {
      const fields = screens(page).getByRole('textbox');
      const f = fields.nth(pick([...Array(await fields.count()).keys()]));
      await f.scrollIntoViewIfNeeded();
      const t = pick(['Ada', 'ada@example.com', 'Call the florist', '']);
      await f.fill(t);
      await f.press(pick(['Enter', 'Tab']));
      return t;
    },
  },
  {
    name: 'press a screen’s button', weight: 2,
    can: async (page) => (await screens(page).locator('button.ld-btn:not(.ld-btn-plain)').count()) > 0,
    run: async (page, pick) => {
      const buttons = screens(page).locator('button.ld-btn:not(.ld-btn-plain)');
      const b = buttons.nth(pick([...Array(await buttons.count()).keys()]));
      const name = await b.innerText();
      await press(b);
      return name;
    },
  },
  { name: 'wait a moment', weight: 3, run: async (page, pick) => { await page.waitForTimeout(pick([100, 400, 1200])); } },
  { name: 'wait for the reply', weight: 2, run: async (page) => { await expect(chat(page)).toHaveAttribute('data-status', /ready|error/, { timeout: 20_000 }); } },
];

/**
 * axe on the whole page. A question asked twice brings the same screen twice, and its named sections, such as two
 * “Coming up” lists, then repeat as landmarks. That's axe's best-practice `landmark-unique`, and a person who asks
 * twice expects the same answer, so the walk leaves it out; tests/chat.e2e.ts checks a single reply with every rule.
 */
const axe = async (page: Page) => (await new AxeBuilder({ page }).disableRules(['landmark-unique']).analyze()).violations;

const SAID = /^(|Daybook is replying\.|Daybook replied(: .+|\.)|You stopped this reply\.|The reply failed: .+|This reply failed\.)$/;
const NOTE = /^(|Next, once this reply ends: “.+”(, in place of “.+”)?\.|You canceled “.+”\.|“.+” is ready to send, and your message stays in the composer\.)$/;

/** What must hold after any step, whatever came before. */
async function check(page: Page, errors: string[]) {
  expect(errors, 'nothing in the console').toEqual([]);
  await expect(composer(page), 'one composer').toHaveCount(1);
  // Focus can pass through <body> for a moment while a control leaves; by the next frame it's somewhere.
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body || !document.activeElement), { message: 'focus isn’t on <body>', timeout: 1500 }).toBe(false);
  // The chat's state is read in one frame, since a reply can end, or a held question start one, between two reads.
  const rules = () => page.evaluate(() => {
    const el = document.querySelector('.ld-chat')!;
    const streaming = /submitted|streaming/.test(el.getAttribute('data-status') ?? '');
    const has = (re: RegExp) => [...el.querySelectorAll('button')].some((b) => re.test(b.getAttribute('aria-label') ?? b.textContent ?? '') && b.checkVisibility());
    const broken: string[] = [];
    if (streaming !== has(/^Stop$/)) broken.push('Stop shows while a reply streams, and only then');
    if (streaming && has(/^Send “/)) broken.push('a held question’s own button shows only once the reply ends');
    if (has(/^Try again$/) !== !!el.querySelector('.ld-chat-failure')) broken.push('Try again shows with a failure, and only then');
    // A reply still streaming, or one that waits for an Allow, offers no Copy or Retry yet.
    if ((streaming || has(/^Allow /)) && has(/^Retry /)) broken.push('no Retry while a reply streams or waits for Allow');
    return broken;
  });
  await expect.poll(rules, { message: 'the chat’s controls match its state', timeout: 1500 }).toEqual([]);

  const said = (await page.locator('.ld-chat-foot > p[role="status"]').first().textContent({ timeout: 2000 })) ?? '';
  expect(said, 'the status line says one of its sentences').toMatch(SAID);
  const note = (await page.locator('.ld-chat-note').textContent({ timeout: 2000 })) ?? '';
  expect(note, 'the held-question line says one of its sentences').toMatch(NOTE);

  const order = await turns(page).evaluateAll((els) => els.map((el) => ({
    id: el.getAttribute('data-message-id'),
    role: el.getAttribute('data-role'),
    ended: !!el.querySelector(':scope > .ld-chat-body > .ld-chat-ending'),
  })));
  expect(new Set(order.map((m) => m.id)).size, 'each message once').toBe(order.length);
  if (order.length) expect(order[0]!.role, 'the conversation starts with the person').toBe('user');
  order.forEach((m, i) => {
    const next = order[i + 1];
    if (m.role === 'assistant' && next) expect(next.role, 'a reply is followed by a question').toBe('user');
    // Two questions in a row only when the first one's reply ended before it began, and says so.
    if (m.role === 'user' && next?.role === 'user') expect(m.ended, `question ${i} says how its reply ended`).toBe(true);
  });
  expect(await page.locator('.ld-chat-msg .ld-chat-ending').count(), 'at most one ending per message').toBeLessThanOrEqual(order.length);

  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(wide, 'the page never scrolls sideways').toBeLessThanOrEqual(1);
}

// A step that can't act fails in seconds, with the walk so far, rather than at the test's end.
test.use({ actionTimeout: 10_000 });

for (const [width, height] of [[1280, 720], [390, 844]] as const) {
  for (const seed of SEEDS) {
    test(`a simulated user takes ${STEPS} steps (seed ${seed}, ${width}px) and the chat holds together`, async ({ page }, info) => {
      test.setTimeout(STEPS * 8_000 + 60_000);
      if (process.env.SIM_SEEDS === 'random') console.log(`Simulated user seed: ${seed}`);
      const rand = random(seed * 31 + width);
      const pick = <T,>(items: T[]) => items[Math.floor(rand() * items.length)]!;
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      // A failed load shows in the console without its address, so it's recorded from the response, with one.
      page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
      page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(`${r.status()} ${r.url()}`); });
      await page.setViewportSize({ width, height });
      await page.goto('/chat.html');
      await expect(composer(page)).toBeFocused();

      const steps: string[] = [];
      const record = () => info.attach('steps', { body: steps.join('\n'), contentType: 'text/plain' });
      try {
        for (let i = 0; i < STEPS; i++) {
          const open: Act[] = [];
          for (const act of ACTS) if (!act.can || (await act.can(page))) open.push(act);
          const total = open.reduce((n, a) => n + a.weight, 0);
          let at = rand() * total;
          const act = open.find((a) => (at -= a.weight) < 0) ?? open.at(-1)!;
          const detail = await act.run(page, pick);
          steps.push(`${i + 1}. ${act.name}${detail ? `: ${detail}` : ''}`);
          await check(page, errors);
          if (i % 8 === 7) expect(await axe(page), 'axe').toEqual([]);
        }

        // However the walk left it, the chat settles and answers.
        await expect(chat(page)).toHaveAttribute('data-status', /ready|error/, { timeout: 30_000 });
        if (await visible(page, /^Send “/).count()) await composer(page).press('Escape');
        await check(page, errors);
        await composer(page).fill('How’s my week?');
        await composer(page).press('Enter');
        await expect(chat(page)).toHaveAttribute('data-status', 'ready', { timeout: 30_000 });
        await expect(turns(page).last().getByRole('heading', { level: 3, name: 'Your week' })).toBeVisible();
        await check(page, errors);
        expect(await axe(page), 'axe').toEqual([]);
      } catch (error) {
        await record();
        (error as Error).message += `\n\nSteps (seed ${seed}, ${width}px):\n${steps.join('\n')}`;
        throw error;
      }
      await record();
    });
  }
}
