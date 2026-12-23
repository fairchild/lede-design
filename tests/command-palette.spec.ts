import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fuseRanks, rankItems } from '../registry/lede/blocks/search-rank';

// CommandPalette and CommandSearch: how results rank, how a second search blends in without moving what Enter opens, and
// where keys and focus go. The fixture page's second search answers after 700ms and fails on a query with "gamma".
const titles = (items: Array<{ title: string; keywords?: string[]; group?: string; description?: string }>, query: string) => rankItems(items, query).map((r) => r.item.title);

test.describe('ranking', () => {
  test('a title that is the query comes first, then a title it starts, a word in a title and a word elsewhere', () => {
    const items = [
      { title: 'Notes', description: 'About the inbox' }, { title: 'Clear my inbox' }, { title: 'Inbox rules' }, { title: 'Inbox' }, { title: 'Mail', keywords: ['inbox'] }, { title: 'Calendar' },
    ];
    expect(titles(items, 'inbox')).toEqual(['Inbox', 'Inbox rules', 'Clear my inbox', 'Mail', 'Notes']);
  });
  test('every word has to match, in any field and any order, when one item can', () => {
    const items = [{ title: 'Q4 budget', group: 'Message' }, { title: 'Budget plan', group: 'File' }];
    expect(titles(items, 'message budget')).toEqual(['Q4 budget']);
    expect(titles(items, '  ')).toEqual([]);
  });
  test('a question finds what its telling words name, and filler words match nothing', () => {
    const items = [{ title: 'Billing', description: 'How to do it' }, { title: 'AccentPicker', description: 'Pick an accent color' }, { title: 'Color', keywords: ['paint'] }];
    expect(titles(items, 'how do I change the accent color?')).toEqual(['AccentPicker', 'Color']);
    expect(titles(items, 'zebra')).toEqual([]);
    expect(titles(items, 'how to')).toEqual(['Billing']);
    expect(titles([{ title: 'Demo' }, { title: 'SegmentedControl', keywords: ['tabs'] }], 'I’d like tabs')).toEqual(['SegmentedControl']);
    expect(titles([{ title: 'Billing plan' }, { title: 'Budget' }], 'plan b zebra')).toEqual(['Billing plan']);
    expect(titles([{ title: 'Billing' }, { title: 'Donations' }], 'I don’t see billing')).toEqual(['Billing']);
  });
  test('a short word counts unless it’s the end of a contraction', () => {
    expect(titles([{ title: 'Deals lost' }, { title: 'Deals won' }], 'won deals')).toEqual(['Deals won']);
    expect(titles([{ title: 'Shirt L' }, { title: 'Shirt M' }], 'shirt m')).toEqual(['Shirt M']);
  });
  test('words that match only inside another word don’t count once some words are missing', () => {
    expect(titles([{ title: 'Update' }], 'date picker')).toEqual([]);
    expect(titles([{ title: 'Update' }], 'date')).toEqual(['Update']);
  });
  test('a slip matches only when nothing matches without one', () => {
    expect(titles([{ title: 'Switch' }, { title: 'Swim' }], 'swich')).toEqual(['Switch']);
    expect(titles([{ title: 'Calendar' }], 'calednar')).toEqual(['Calendar']);
    expect(titles([{ title: 'Trials' }, { title: 'Trails' }], 'trials')).toEqual(['Trials']);
    expect(titles([{ title: 'Payment provider trial' }], 'trip')).toEqual([]);
  });
  test('accents and case don’t matter, and the marked range is the title’s own', () => {
    const [hit] = rankItems([{ title: 'Café Tomás' }], 'tomas');
    expect('Café Tomás'.slice(...hit.ranges[0])).toBe('Tomás');
    expect(rankItems([{ title: '東京 office' }], '東京')).toHaveLength(1);
    // The same letters with their accents as separate marks, as a Mac names files.
    const apart = 'Notes Tomás 2'.normalize('NFD');
    const [same] = rankItems([{ title: apart }], 'tomás');
    expect(apart.slice(...same.ranges[0])).toBe('Tomás'.normalize('NFD'));
    expect(titles([{ title: 'दिन की हवा नई' }, { title: 'हिन्दी' }], 'हिन्दी')).toEqual(['हिन्दी']);
  });
  test('equal matches keep their order', () => {
    expect(titles([{ title: 'Host b' }, { title: 'Host a' }], 'host')).toEqual(['Host b', 'Host a']);
  });
  test('fusing puts what both lists hold above what one puts first, and counts a repeat once', () => {
    expect(fuseRanks([['a', 'b', 'c'], ['d', 'b']])).toEqual(['b', 'a', 'd', 'c']);
    expect(fuseRanks([['a', 'b'], []])).toEqual(['a', 'b']);
    expect(fuseRanks([['a', 'a', 'b'], ['b']])).toEqual(['b', 'a']);
  });
});

const FIXTURE = '/fixtures/command-palette';
const mod = (page: Page) => page.evaluate(() => (/mac/i.test(navigator.platform) ? 'Meta' : 'Control'));
const palette = (page: Page) => page.getByRole('dialog', { name: 'Venue palette' });
const shown = (page: Page) => page.getByRole('option').locator('.ld-cmd-title').allTextContents();
const highlighted = (page: Page) => page.locator('.ld-cmd-item[data-highlighted] .ld-cmd-title');

test.describe('the palette', () => {
  test('its keys open and close it, and focus returns to where it was', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A keyboard path.');
    await page.goto(FIXTURE);
    const ask = page.getByRole('button', { name: 'Ask first' });
    await ask.focus();
    const key = `${await mod(page)}+j`;
    await page.keyboard.press(key);
    const field = palette(page).getByRole('combobox', { name: 'Venue palette' });
    await expect(field).toBeFocused();
    await expect(highlighted(page)).toHaveText('Harbor alpha');
    await page.keyboard.press(key);
    await expect(palette(page)).toHaveCount(0);
    await expect(ask).toBeFocused();
    // Not over another dialog, whose own keys come first.
    await page.keyboard.press('Enter');
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await page.keyboard.press(key);
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await expect(palette(page)).toHaveCount(0);
  });

  test('Escape clears the text, then closes the palette, and the page stays', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A keyboard path.');
    await page.goto(FIXTURE);
    await page.getByRole('button', { name: 'Open the palette' }).click();
    const field = palette(page).getByRole('combobox');
    await field.pressSequentially('harbor');
    await page.keyboard.press('ArrowDown');
    await expect(highlighted(page)).toHaveText('Harbor beta');
    await page.keyboard.press('Escape');
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
    await expect(highlighted(page)).toHaveText('Harbor alpha');
    await page.keyboard.press('Escape');
    await expect(palette(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Open the palette' })).toBeFocused();
    await expect(page).toHaveURL(new RegExp(`${FIXTURE}$`));
  });

  test('letters typed as soon as its keys are pressed all land in the field', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A keyboard path.');
    await page.goto(FIXTURE);
    await page.getByRole('button', { name: 'Ask first' }).focus();
    // Read in the key's own task, before a frame passes, since the next letter can come that soon.
    const focused = await page.evaluate(async (command) => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', code: 'KeyJ', [command]: true, bubbles: true, cancelable: true }));
      for (let turn = 0; turn < 5; turn += 1) await Promise.resolve();
      return document.activeElement?.getAttribute('aria-label');
    }, (await mod(page)) === 'Meta' ? 'metaKey' : 'ctrlKey');
    expect(focused).toBe('Venue palette');
  });

  test('going back closes it, and focus stays with the page', async ({ page }) => {
    await page.goto('/blocks');
    await page.getByRole('link', { name: 'Search and commands guide' }).click();
    await page.getByRole('button', { name: 'Search docs', exact: true }).filter({ visible: true }).click();
    await page.getByRole('combobox', { name: 'Search the docs' }).fill('chat');
    await page.goBack();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/\/blocks$/);
    await expect(page.getByRole('link', { name: 'Search and commands guide' })).toBeFocused();
  });

  test('it keeps one size as results come and go, and shows its keys only when they do something', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The hints are for a keyboard.');
    await page.goto(FIXTURE);
    await page.getByRole('button', { name: 'Open the palette' }).click();
    const height = async () => (await palette(page).boundingBox())!.height;
    const before = await height();
    await expect(page.locator('.ld-cmd-keys')).toBeVisible();
    await palette(page).getByRole('combobox').fill('beta');
    expect(await height()).toBe(before);
    await palette(page).getByRole('combobox').fill('qqq');
    await expect(page.locator('.ld-cmd-keys')).toHaveCount(0);
    expect(await height()).toBe(before);
  });

  test('a second search blends in, and the highlighted result keeps its place', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A keyboard path.');
    await page.goto(FIXTURE);
    await page.getByRole('button', { name: 'Open the palette' }).click();
    await palette(page).getByRole('combobox').pressSequentially('harbor');
    expect(await shown(page)).toEqual(['Harbor alpha', 'Harbor beta', 'Harbor gamma']);
    await expect(palette(page)).toContainText('Searching…');
    await expect(highlighted(page)).toHaveText('Harbor alpha');
    await expect(palette(page).getByRole('status')).toHaveText('4 results');
    // Gamma and beta, which both searches found, rank above alpha, which stays first because it's highlighted.
    expect(await shown(page)).toEqual(['Harbor alpha', 'Harbor gamma', 'Harbor beta', 'Pier delta']);
    await expect(highlighted(page)).toHaveText('Harbor alpha');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/chose=alpha$/);
    await expect(palette(page)).toHaveCount(0);
  });

  test('a second Enter as it closes doesn’t run the command again, and opening it again starts over', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A keyboard path.');
    await page.goto(FIXTURE);
    await page.getByRole('button', { name: 'Open the palette' }).click();
    const field = palette(page).getByRole('combobox');
    await field.pressSequentially('count');
    await expect(highlighted(page)).toHaveText('Count one');
    const key = `${await mod(page)}+j`;
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.press(key);
    await expect(page.getByText('Counted 1', { exact: true })).toBeVisible();
    await expect(field).toHaveValue('');
    await expect(highlighted(page)).toHaveText('Harbor alpha');
  });

  test('a double Enter on a command leaves it closed', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A keyboard path.');
    await page.goto(FIXTURE);
    await page.getByRole('button', { name: 'Open the palette' }).click();
    await palette(page).getByRole('combobox').pressSequentially('count');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
    await page.keyboard.press('Enter');
    await expect(palette(page)).toHaveCount(0);
    await expect(page.getByText('Counted 1', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open the palette' })).toBeFocused();
  });

  test('focus returns to where it was after Tab has gone round the palette', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A keyboard path.');
    await page.goto(FIXTURE);
    const ask = page.getByRole('button', { name: 'Ask first' });
    await ask.focus();
    await page.keyboard.press(`${await mod(page)}+j`);
    const field = palette(page).getByRole('combobox');
    await expect(field).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(palette(page).getByRole('button', { name: 'Close' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(field).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(palette(page)).toHaveCount(0);
    await expect(ask).toBeFocused();
  });

  test('a second search’s answer comes before items that match only some of the words', async ({ page }) => {
    await page.goto('/blocks/command-palette');
    const field = page.getByRole('combobox', { name: 'Search Daybook' });
    await field.fill('trip plan');
    await expect(page.locator('.ld-cmd-status')).toHaveText('2 results');
    await expect(page.getByRole('option').first()).toContainText('Team offsite in March');
  });

  test('a failure isn’t shown again while the same words are searched again', async ({ page }) => {
    await page.goto(FIXTURE);
    await page.getByRole('button', { name: 'Open the palette' }).click();
    const field = palette(page).getByRole('combobox');
    const status = palette(page).locator('.ld-cmd-status');
    await field.fill('gamma');
    await expect(status).toContainText('failed');
    await field.fill('gamm');
    await field.fill('gamma');
    await expect(status).toHaveText('Searching…');
  });

  test('a second search that fails leaves the matches and says so', async ({ page }) => {
    await page.goto(FIXTURE);
    await page.getByRole('button', { name: 'Open the palette' }).click();
    await palette(page).getByRole('combobox').fill('gamma');
    await expect(palette(page).getByRole('status')).toHaveText('Part of the search failed, so some results may be missing.');
    expect(await shown(page)).toEqual(['Harbor gamma']);
  });

  test('a command runs once and closes the palette, and a modified click on a link leaves it open', async ({ page, context, isMobile }) => {
    await page.goto(FIXTURE);
    const open = page.getByRole('button', { name: 'Open the palette' });
    await open.click();
    await palette(page).getByRole('option', { name: 'Count one' }).click();
    await expect(page.getByText('Counted 1', { exact: true })).toBeVisible();
    await expect(palette(page)).toHaveCount(0);
    await expect(open).toBeFocused();
    if (isMobile) return;
    await open.click();
    const tab = context.waitForEvent('page');
    await palette(page).getByRole('option', { name: 'Harbor beta' }).click({ modifiers: ['ControlOrMeta'] });
    await (await tab).close();
    await expect(palette(page)).toBeVisible();
  });
});

test.describe('the field', () => {
  test('Escape closes the results, clears the text, then leaves for the page', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A keyboard path.');
    await page.goto(FIXTURE);
    const field = page.getByRole('combobox', { name: 'Find a venue' });
    await field.click();
    await field.pressSequentially('beta');
    await expect(highlighted(page)).toHaveText('Harbor beta');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await expect(field).toHaveValue('beta');
    await page.keyboard.press('Escape');
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/blocks$/);
  });

  test('a click on a field that holds text shows its results with the first highlighted', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A keyboard path.');
    await page.goto(FIXTURE);
    const field = page.getByRole('combobox', { name: 'Find a venue' });
    await field.click();
    await field.pressSequentially('beta');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await field.click();
    await expect(highlighted(page)).toHaveText('Harbor beta');
  });

  test('Escape after a command leaves for the page', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A keyboard path.');
    await page.goto(FIXTURE);
    const field = page.getByRole('combobox', { name: 'Find a venue' });
    await field.click();
    await field.pressSequentially('count');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Counted 1', { exact: true })).toBeVisible();
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/blocks$/);
  });

  test('choosing a result empties the field and follows it', async ({ page }) => {
    await page.goto(FIXTURE);
    const field = page.getByRole('combobox', { name: 'Find a venue' });
    await field.click();
    await field.pressSequentially('beta');
    await page.getByRole('option', { name: 'Harbor beta' }).click();
    await expect(page).toHaveURL(/chose=beta$/);
    await expect(field).toHaveValue('');
    await expect(page.getByRole('listbox')).toHaveCount(0);
  });
});

test.describe('looks', () => {
  for (const look of ['lede', 'skeuo', 'brutal', 'broadsheet']) {
    test(`the highlighted result stands out from the popup, ${look}`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'The colors are the same on a phone.');
      for (const scheme of ['light', 'dark']) {
        await page.goto(`/blocks/command-palette?look=${look}&scheme=${scheme}`);
        await page.getByRole('combobox', { name: 'Search Daybook' }).fill('budget');
        await expect(highlighted(page)).toBeVisible();
        const background = (selector: string) => page.locator(selector).evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(await background('.ld-cmd-item[data-highlighted]'), scheme).not.toBe(await background('.ld-cmd-popup'));
      }
    });
  }
});

test.describe('the docs’ search', () => {
  const WORDS: Array<[query: string, first: string]> = [
    ['how do I install this', 'Install'], ['npm', 'Install'], ['tabs', 'SegmentedControl'], ['modal', 'Dialog'], ['snackbar', 'ToastProvider'], ['radio button', 'RadioGroup'], ['dropdown', 'ListGroup & ListRow'],
    ['accordion', 'Disclosure'], ['badge', 'StatusText'], ['chat demo', 'Chat demo, full screen'], ['how do I change the accent color', 'AccentPicker'], ['a11y', 'Accessibility'],
  ];
  test('people’s own words find the part, and a miss offers where to go next', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Search docs', exact: true }).filter({ visible: true }).click();
    const field = page.getByRole('combobox', { name: 'Search the docs' });
    for (const [query, first] of WORDS) {
      await field.fill(query);
      await expect(highlighted(page), query).toHaveText(first);
    }
    await field.fill('carousel');
    expect(await shown(page)).toEqual(['Browse every part by what it’s for', 'Ask for it on GitHub']);
    await expect(page.locator('.ld-cmd-status')).toHaveText('No results for “carousel”');
    await field.press('Enter');
    await expect(page).toHaveURL(/\/choose$/);
  });

  test('a result that names a section lands on its heading, on another page and on the same one', async ({ page }) => {
    await page.goto('/');
    const find = async (query: string) => {
      await page.getByRole('button', { name: 'Search docs', exact: true }).filter({ visible: true }).click();
      const field = page.getByRole('combobox', { name: 'Search the docs' });
      await field.fill(query);
      await field.press('Enter');
    };
    await find('filters a list as people type');
    await expect(page).toHaveURL(/\/components#c-search$/);
    await expect(page.getByRole('heading', { level: 2, name: 'SearchField' })).toBeFocused();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: 'SearchField' })).toBeFocused();
    await find('turns on or off at once');
    await expect(page).toHaveURL(/\/components#c-switch$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Switch' })).toBeFocused();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: 'Switch' })).toBeFocused();
    await find('use dark mode');
    await expect(page).toHaveURL(/scheme=dark/);
  });

  for (const scheme of ['light', 'dark'] as const) {
    for (const contrast of ['auto', 'high'] as const) {
      test(`axe finds nothing in the open palette or the field’s results, ${scheme} ${contrast}`, async ({ page }) => {
        await page.goto(`/blocks/command-palette?scheme=${scheme}&contrast=${contrast}`);
        const field = page.getByRole('combobox', { name: 'Search Daybook' });
        await field.click();
        await field.fill('budget');
        await expect(page.getByRole('option').first()).toBeVisible();
        await page.waitForTimeout(600);
        // The parts alone: the closed page is checked with every route, and Base UI hides it from assistive tech meanwhile.
        expect((await new AxeBuilder({ page }).include('.docs-command-demo .ld-search').include('.ld-cmd-popup').analyze()).violations).toEqual([]);
        await field.press('Escape');
        await page.getByRole('button', { name: 'Search docs', exact: true }).filter({ visible: true }).click();
        await page.getByRole('combobox', { name: 'Search the docs' }).fill('chat');
        await page.waitForTimeout(600);
        expect((await new AxeBuilder({ page }).include('.ld-cmd').analyze()).violations).toEqual([]);
      });
    }
  }
});
