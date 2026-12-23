import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

// A simulated user of the Chat block, on its guide page with the scripted replies of src/data/chat-script.ts. Each run
// is a walk of seeded random steps, the way people really use a chat: they ask, ask again before the reply ends,
// stop it, press Escape, answer Allow or Deny late or not at all, open steps and reasoning, retry, edit, copy, scroll
// away and tab around. After every step the chat must still hold together: nothing in the console, focus never on
// <body>, Stop only while a reply streams, messages in an order that makes sense and status lines that say one of
// the things they can say. Every few steps and at the end axe checks the chat, and at the end it has to answer one
// more question. integrations/json-render-chat/tests/simulated-user.e2e.ts walks the same way through replies that
// bring screens.
//
// The seeds are fixed, so a failure reproduces: its message lists the steps taken. `SIM_SEEDS=7,8,9` picks seeds,
// `SIM_STEPS=80` walks further, and `SIM_SEEDS=random` explores, printing the seed it chose.

const STEPS = Number(process.env.SIM_STEPS ?? 24);
const SEEDS = process.env.SIM_SEEDS === 'random'
  ? [Math.floor(Math.random() * 2 ** 31)]
  : (process.env.SIM_SEEDS ?? '1,2,3').split(',').map(Number);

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

const QUESTIONS = ['How’s my week?', 'How do I install the chat?', 'Archive my old newsletters', 'Lose the connection', 'What can you do?', 'thanks!'];

const demo = (page: Page) => page.locator('.docs-chat-demo');
const chat = (page: Page) => demo(page).locator('.ld-chat');
const composer = (page: Page) => demo(page).locator('.ld-chat-foot').getByRole('textbox', { name: 'Message' });
const conversation = (page: Page) => demo(page).getByRole('region', { name: 'Conversation' });
const turns = (page: Page) => conversation(page).locator('article.ld-chat-msg');
const button = (page: Page, name: string | RegExp, exact = false) => demo(page).getByRole('button', { name, exact }).filter({ visible: true });
const count = async (page: Page, name: string | RegExp) => button(page, name).count();

type Pick = <T>(items: T[]) => T;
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
interface Act { name: string; weight: number; can?: (page: Page) => Promise<boolean>; run: (page: Page, pick: Pick) => Promise<string | void> }
const nth = async (page: Page, name: RegExp, pick: Pick) => { const all = button(page, name); return all.nth(pick([...Array(await all.count()).keys()])); };

const ACTS: Act[] = [
  { name: 'ask', weight: 6, run: async (page, pick) => { const q = pick(QUESTIONS); await composer(page).fill(q); await composer(page).press('Enter'); return q; } },
  {
    name: 'ask by Send', weight: 2,
    run: async (page, pick) => { const q = pick(QUESTIONS); await composer(page).fill(q); await button(page, 'Send', true).first().click(); return q; },
  },
  {
    name: 'suggestion', weight: 2,
    can: async (page) => (await demo(page).getByRole('list', { name: 'Suggestions' }).getByRole('button').count()) > 0,
    run: async (page, pick) => {
      const b = demo(page).getByRole('list', { name: 'Suggestions' }).getByRole('button');
      const one = b.nth(pick([...Array(await b.count()).keys()]));
      const text = await one.innerText();
      await one.click();
      return text;
    },
  },
  { name: 'type a draft', weight: 2, run: async (page, pick) => { const t = pick(['and Friday?', 'hmm', 'wait']); await composer(page).fill(t); return t; } },
  { name: 'clear the draft', weight: 1, run: async (page) => { await composer(page).fill(''); } },
  { name: 'Stop', weight: 3, can: async (page) => (await count(page, /^Stop$/)) > 0, run: (page) => stopReply(button(page, 'Stop', true)) },
  { name: 'Escape in the composer', weight: 3, run: async (page) => { await composer(page).press('Escape'); } },
  { name: 'Allow', weight: 3, can: async (page) => (await count(page, /^Allow /)) > 0, run: async (page, pick) => { await press(await nth(page, /^Allow /, pick)); } },
  { name: 'Deny', weight: 2, can: async (page) => (await count(page, /^Deny /)) > 0, run: async (page, pick) => { await press(await nth(page, /^Deny /, pick)); } },
  { name: 'Try again', weight: 3, can: async (page) => (await count(page, /^Try again$/)) > 0, run: async (page) => { await button(page, 'Try again', true).click(); } },
  { name: 'send the held question', weight: 3, can: async (page) => (await count(page, /^Send “/)) > 0, run: async (page) => { await button(page, /^Send “/).click(); } },
  { name: 'Retry', weight: 1, can: async (page) => (await count(page, /^Retry /)) > 0, run: async (page) => { await press(button(page, /^Retry /)); } },
  {
    name: 'edit a question', weight: 2,
    can: async (page) => (await count(page, /^Edit /)) > 0,
    run: async (page, pick) => {
      await press(await nth(page, /^Edit /, pick));
      const q = pick(QUESTIONS);
      await composer(page).fill(q);
      const key = pick(['Enter', 'Escape']);
      await composer(page).press(key);
      return `${q}, then ${key}`;
    },
  },
  { name: 'Copy', weight: 1, can: async (page) => (await count(page, /^Copy /)) > 0, run: async (page, pick) => { await press(await nth(page, /^Copy /, pick)); } },
  {
    name: 'open or close a step', weight: 2,
    can: async (page) => (await conversation(page).locator('.ld-chat-step-head').count()) > 0,
    run: async (page, pick) => {
      const heads = conversation(page).locator('.ld-chat-step-head');
      const head = heads.nth(pick([...Array(await heads.count()).keys()]));
      await press(head);
      return (await head.innerText()).split('\n')[0];
    },
  },
  {
    name: 'open or close the reasoning', weight: 1,
    can: async (page) => (await count(page, /^(Thinking|Thought for|Reasoning)/)) > 0,
    run: async (page, pick) => { await press(await nth(page, /^(Thinking|Thought for|Reasoning)/, pick)); },
  },
  { name: 'scroll up', weight: 3, run: async (page, pick) => { await conversation(page).hover(); await page.mouse.wheel(0, -pick([200, 600, 5000])); } },
  { name: 'scroll down', weight: 1, run: async (page) => { await conversation(page).hover(); await page.mouse.wheel(0, 800); } },
  { name: 'Jump to latest', weight: 2, can: async (page) => (await count(page, 'Jump to latest')) > 0, run: async (page) => { await button(page, 'Jump to latest').click(); } },
  {
    name: 'Tab around', weight: 2,
    run: async (page, pick) => {
      await composer(page).focus();
      const keys = pick([['Shift+Tab'], ['Shift+Tab', 'Shift+Tab', 'Shift+Tab'], ['Tab'], ['Shift+Tab', 'Tab']]);
      for (const key of keys) await page.keyboard.press(key);
      return keys.join(' ');
    },
  },
  { name: 'wait a moment', weight: 3, run: async (page, pick) => { await page.waitForTimeout(pick([100, 400, 1200])); } },
  { name: 'wait for the reply', weight: 2, run: async (page) => { await expect(chat(page)).toHaveAttribute('data-status', /ready|error/, { timeout: 20_000 }); } },
];

const SAID = /^(|Daybook is replying\.|Daybook replied(: .+|\.)|You stopped this reply\.|The reply failed: .+|This reply failed\.|Allow .+\?)$/;
const NOTE = /^(|Next, once this reply ends: “.+”(, in place of “.+”)?\.|You canceled “.+”\.|“.+” is ready to send, and your message stays in the composer\.)$/;
const axe = async (page: Page) => (await new AxeBuilder({ page }).include('.docs-chat-demo').analyze()).violations;

/** What must hold after any step, whatever came before. */
async function check(page: Page, errors: string[]) {
  expect(errors, 'nothing in the console').toEqual([]);
  await expect(composer(page), 'one composer').toHaveCount(1);
  // Focus can pass through <body> for a moment while a control leaves; by the next frame it's somewhere.
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body || !document.activeElement), { message: 'focus isn’t on <body>', timeout: 1500 }).toBe(false);
  // The chat's state is read in one frame, since a reply can end, or a held question start one, between two reads.
  const rules = () => page.evaluate(() => {
    const el = document.querySelector('.docs-chat-demo .ld-chat')!;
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

  const said = (await demo(page).locator('.ld-chat-foot > p[role="status"]').first().textContent({ timeout: 2000 })) ?? '';
  expect(said, 'the status line says one of its sentences').toMatch(SAID);
  const note = (await demo(page).locator('.ld-chat-note').textContent({ timeout: 2000 })) ?? '';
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

  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(wide, 'the page never scrolls sideways').toBeLessThanOrEqual(1);
}

test.describe('Chat, used by a simulated person', () => {
  // A step that can't act fails in seconds, with the walk so far, rather than at the test's end.
  test.use({ actionTimeout: 10_000 });
  // The walk is the same at every scheme, so it runs on the desktop and the phone only.
  test.beforeEach(({}, info) => test.skip(!['desktop', 'phone'].includes(info.project.name), 'desktop and phone only'));

  for (const seed of SEEDS) {
    test(`a simulated user takes ${STEPS} steps (seed ${seed}) and the chat holds together`, async ({ page, context }, info) => {
      test.setTimeout(STEPS * 8_000 + 60_000);
      if (process.env.SIM_SEEDS === 'random') console.log(`Simulated user seed: ${seed}`);
      await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => undefined);
      const rand = random(seed * 31 + (info.project.name === 'phone' ? 7 : 0));
      const pick: Pick = (items) => items[Math.floor(rand() * items.length)]!;
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      // A failed load shows in the console without its address, so it's recorded from the response, with one.
      page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
      page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(`${r.status()} ${r.url()}`); });
      await page.goto('/blocks/chat');
      await composer(page).scrollIntoViewIfNeeded();
      await composer(page).focus();

      const steps: string[] = [];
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

        // However the walk left it, the chat settles and answers. A step that waits for Allow is answered first.
        while (await count(page, /^Deny /)) await button(page, /^Deny /).first().click();
        await expect(chat(page)).toHaveAttribute('data-status', /ready|error/, { timeout: 30_000 });
        if (await count(page, /^Send “/)) await composer(page).press('Escape');
        await check(page, errors);
        await composer(page).fill('How’s my week?');
        await composer(page).press('Enter');
        await expect(chat(page)).toHaveAttribute('data-status', 'ready', { timeout: 30_000 });
        await expect(turns(page).last().getByRole('table')).toContainText('Venue walkthrough');
        await check(page, errors);
        expect(await axe(page), 'axe').toEqual([]);
      } catch (error) {
        (error as Error).message += `\n\nSteps (seed ${seed}, ${info.project.name}):\n${steps.join('\n')}`;
        throw error;
      } finally {
        await info.attach('steps', { body: steps.join('\n'), contentType: 'text/plain' });
      }
    });
  }
});
