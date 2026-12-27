// The custom elements for pages with no build step. The page in artifacts.md is opened as the guide prints it, from this
// build's /r/, and each element is put beside the React component it stands in for, from the same folder's lede.js.
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
const GUIDE = readFileSync('public/r/artifacts.md', 'utf8');
/** The guide's ```html blocks, its page and then the plain markup, with the CDN's URLs pointed at this build. */
const [PAGE, MARKUP] = [...GUIDE.matchAll(/```html\n([\s\S]*?)```/g)].map(([, code]) => code.replaceAll(`https://cdn.jsdelivr.net/npm/lede-design@${version}/`, '/r/'));
const THEMES = ['light', 'dark', 'light-hc', 'dark-hc'];
const LOOKS = [null, 'skeuo', 'brutal', 'broadsheet'];
const LOOK_LINKS = LOOKS.filter(Boolean).map((look) => `<link rel="stylesheet" href="/r/lede-${look}.css">`).join('');

test.skip(({ isMobile }) => isMobile, 'These are pages of a few controls: desktop is enough.');

async function open(page: Page, html: string) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/lede-elements-test.html', (route) => route.fulfill({ contentType: 'text/html', body: html }));
  await page.goto('/lede-elements-test.html');
  return errors;
}
/** A page around `body` with the stylesheet and the elements. */
const shell = (body: string, head = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Elements</title><link rel="stylesheet" href="/r/lede.css">${head}<script src="/r/lede-elements.js" defer></script></head><body>${body}</body></html>`;

/** Waits for the page to stop moving: every transition done, and none begun in the two frames after. */
const rest = (page: Page) => page.evaluate(async () => {
  const frame = () => new Promise(requestAnimationFrame);
  do {
    await Promise.allSettled(document.getAnimations().map((animation) => animation.finished));
    await frame();
    await frame();
  } while (document.getAnimations().length);
});
/** Shows a theme and a look, with its fonts in and its transitions done. A font that arrived later would resize the text
 *  between one side's measurement and the other's. `<ld-page>` keeps a theme that something else sets. */
async function show(page: Page, theme: string, look: string | null) {
  await page.evaluate(([t, l]) => {
    document.documentElement.dataset.theme = t!;
    if (l) document.documentElement.dataset.look = l; else delete document.documentElement.dataset.look;
  }, [theme, look]);
  await page.evaluate(() => Promise.allSettled([...document.fonts].map((face) => face.load())));
  await rest(page);
}
async function violations(page: Page) {
  const result = await new AxeBuilder({ page }).analyze();
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

/** Each element, and the React component's name and props for the same thing. `rows` are ListRow props. */
const PAIRS: [name: string, html: string, react: string][] = [
  ['a list', `<ld-list heading="Sync" summary="On for 2 devices" footer="Checked now">
      <ld-row heading="Appearance" subtitle="Follows the system" value="Automatic" href="#a"></ld-row>
      <ld-row heading="Account" href="#b" current><span slot="leading" class="ld-tile">A</span></ld-row>
      <ld-row heading="Sync across devices"><ld-switch checked></ld-switch></ld-row>
      <ld-row heading="Work laptop" subtitle="Seen today"><ld-menu><button>Rename</button></ld-menu></ld-row>
      <ld-row heading="Phone" value="On" href="#c"><ld-menu><button>Rename</button></ld-menu></ld-row>
    </ld-list>`,
  `h(L.ListGroup, { title: 'Sync', summary: 'On for 2 devices', footer: 'Checked now' },
      h(L.ListRow, { title: 'Appearance', subtitle: 'Follows the system', value: 'Automatic', href: '#a' }),
      h(L.ListRow, { title: 'Account', href: '#b', current: true, leading: h('span', { className: 'ld-tile' }, 'A') }),
      h(L.ListRow, { title: 'Sync across devices', trailing: h(L.Switch, { 'aria-label': 'Sync across devices', defaultChecked: true }) }),
      h(L.ListRow, { title: 'Work laptop', subtitle: 'Seen today', swipe: false, actions: [{ label: 'Rename' }] }),
      h(L.ListRow, { title: 'Phone', value: 'On', href: '#c', swipe: false, actions: [{ label: 'Rename' }] }))`],
  ['an empty list', '<ld-list heading="Hosts" empty="No hosts match"></ld-list>', `h(L.ListGroup, { title: 'Hosts', empty: 'No hosts match' })`],
  ['a switch', '<ld-switch label="Push alerts" checked></ld-switch>', `h(L.Switch, { label: 'Push alerts', defaultChecked: true })`],
  ['a switch that is off', '<ld-switch label="Email alerts"></ld-switch>', `h(L.Switch, { label: 'Email alerts' })`],
  ['a disabled switch', '<ld-switch label="Text alerts" disabled></ld-switch>', `h(L.Switch, { label: 'Text alerts', disabled: true })`],
  ['a segmented control', '<ld-segmented label="Density" options="Regular, Compact, Touch" value="Compact"></ld-segmented>', `h(L.SegmentedControl, { label: 'Density', options: ['Regular', 'Compact', 'Touch'], defaultValue: 'Compact' })`],
  ['a small one the width of its place', '<ld-segmented label="Range" options="Day, Week" size="sm" block></ld-segmented>', `h(L.SegmentedControl, { label: 'Range', options: ['Day', 'Week'], size: 'sm', block: true, defaultValue: 'Day' })`],
  ['one too wide for its place', '<ld-segmented label="Plan" options="Everything at once, Only what changed, Nothing for now"></ld-segmented>', `h(L.SegmentedControl, { label: 'Plan', options: ['Everything at once', 'Only what changed', 'Nothing for now'], defaultValue: 'Everything at once' })`],
  ['a disclosure', '<ld-disclosure heading="Alerts" summary="Push on, email off" meta="2">Body</ld-disclosure>', `h(L.Disclosure, { title: 'Alerts', summary: 'Push on, email off', meta: '2' }, 'Body')`],
  ['an open, plain disclosure', '<ld-disclosure heading="Details" open variant="plain">Body</ld-disclosure>', `h(L.Disclosure, { title: 'Details', defaultOpen: true, variant: 'plain' }, 'Body')`],
  ['a dialog’s button', '<ld-alert-dialog trigger="Delete account" heading="Delete it?" tone="critical"></ld-alert-dialog>', `h(L.AlertDialog, { trigger: h(L.Button, { tone: 'critical' }, 'Delete account'), title: 'Delete it?', confirmLabel: 'OK', tone: 'critical' })`],
  ['a field', '<ld-text-field label="Name" hint="As on your card"></ld-text-field>', `h(L.TextField, { label: 'Name', hint: 'As on your card' })`],
  ['a field with an error', '<ld-text-field label="Email" error="Add an @" size="lg" value="x"></ld-text-field>', `h(L.TextField, { label: 'Email', error: 'Add an @', size: 'lg', defaultValue: 'x' })`],
  ['a text area', '<ld-text-field label="Notes" rows="3" value="Hi"></ld-text-field>', `h(L.TextField, { label: 'Notes', multiline: true, rows: 3, defaultValue: 'Hi' })`],
];
const SIDE_BY_SIDE = shell(`<main class="ld-theme" data-surface="grouped" style="padding:24px"><h1>Pairs</h1>
  ${PAIRS.map(([, html]) => `<div class="pair" style="display:grid;grid-template-columns:360px 360px;gap:40px;margin-block:12px"><div>${html}</div><div></div></div>`).join('\n')}</main>
  <script src="/r/react.js"></script><script src="/r/react-dom.js"></script><script src="/r/lede.js"></script>
  <script>
    const h = React.createElement, L = window.Lede;
    [${PAIRS.map(([, , react]) => react).join(',\n')}].forEach((node, i) => ReactDOM.createRoot(document.querySelectorAll('.pair')[i].lastElementChild).render(node));
  </script>`, LOOK_LINKS);

/** What differs between the two sides of each pair: the number of visible parts, and each part's box and styles. */
const differences = (page: Page) => page.evaluate(() => {
  const STYLES = ['color', 'backgroundColor', 'backgroundImage', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'paddingTop', 'paddingLeft', 'borderTopWidth', 'borderTopColor', 'borderRadius', 'boxShadow', 'opacity'] as const;
  const seen = (node: Element) => node.checkVisibility({ contentVisibilityAuto: true }) && node.getBoundingClientRect().width > 1;
  const found: string[] = [];
  document.querySelectorAll('.pair').forEach((pair, at) => {
    const [ours, theirs] = [...pair.children];
    const [a, b] = [ours.getBoundingClientRect(), theirs.getBoundingClientRect()];
    const parts = (side: Element, name: string) => [...side.querySelectorAll(`.${name}`)].filter(seen);
    // The switch's box and its native input are the element's own, and its menu sits in the trailing slot, which React's
    // doesn't need. The parts inside them are compared.
    const names = new Set([...pair.querySelectorAll('[class*="ld-"]')].filter(seen).flatMap((node) => [...node.classList]).filter((name) => /^ld-(?!(switch-(box|input|disabled)|row-trailing)$)/.test(name)));
    for (const name of names) {
      const [mine, reacts] = [parts(ours, name), parts(theirs, name)];
      if (mine.length !== reacts.length) { found.push(`${at} .${name}: ${mine.length} and ${reacts.length}`); continue; }
      mine.forEach((node, i) => {
        const [m, r] = [node.getBoundingClientRect(), reacts[i].getBoundingClientRect()];
        const box = [m.x - a.x - (r.x - b.x), m.y - a.y - (r.y - b.y), m.width - r.width, m.height - r.height];
        if (box.some((off) => Math.abs(off) > 0.6)) found.push(`${at} .${name}: box off by ${box.map((off) => off.toFixed(1)).join(' ')}`);
        const [ms, rs] = [getComputedStyle(node), getComputedStyle(reacts[i])];
        for (const style of STYLES) if (ms[style] !== rs[style]) found.push(`${at} .${name}: ${style} ${ms[style]} and ${rs[style]}`);
      });
    }
  });
  return found;
});

test('each element looks and reads like its React component, in every theme and look', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 860, height: 1400 });
  const errors = await open(page, SIDE_BY_SIDE);
  await expect(page.locator('.pair').last().getByRole('textbox')).toHaveCount(2);
  for (const look of LOOKS) {
    for (const theme of THEMES) {
      await show(page, theme, look);
      // The segmented control fits itself to its font on the next frame.
      await expect.poll(() => differences(page), { message: `${look ?? 'lede'} · ${theme}` }).toEqual([]);
    }
  }
  for (const [i, [name]] of PAIRS.entries()) {
    const sides = page.locator('.pair').nth(i).locator(':scope > div');
    // A hint is a paragraph in both, and an error is one only here, so the text is what counts.
    const tree = async (at: number) => (await sides.nth(at).ariaSnapshot()).replace(/^\s*- (paragraph|text): /gm, ' ').replace(/\s+/g, ' ').trim();
    expect(await tree(0), name).toBe(await tree(1));
  }
  expect(errors).toEqual([]);
});

test('an open menu and dialog look like the React ones', async ({ page }) => {
  await page.setViewportSize({ width: 860, height: 1400 });
  // Measured at rest: each grows from a smaller size as it opens.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, SIDE_BY_SIDE);
  await expect(page.getByRole('button', { name: 'Delete account' })).toHaveCount(2);
  const drawn = (name: string, trigger: number) => page.locator(`.${name}:visible`).evaluateAll((nodes, at) => {
    const from = document.querySelectorAll('.pair .ld-row-more')[at].getBoundingClientRect();
    return nodes.map((node) => {
      const box = node.getBoundingClientRect();
      const { color, backgroundColor, fontSize, fontWeight, lineHeight, paddingTop, paddingLeft, borderRadius, boxShadow } = getComputedStyle(node);
      return { size: [box.width, box.height], from: [box.right - from.right, box.top - from.bottom], color, backgroundColor, fontSize, fontWeight, lineHeight, paddingTop, paddingLeft, borderRadius, boxShadow };
    });
  }, trigger);
  /** The same parts, each edge within a pixel: Base UI rounds where it puts a menu. */
  const near = (value: unknown): unknown => (typeof value === 'number' ? expect.closeTo(value, -0.3)
    : Array.isArray(value) ? value.map(near)
      : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, near(inner)])) : value);
  for (const look of LOOKS) {
    for (const theme of ['light', 'dark-hc']) {
      const about = `${look ?? 'lede'} · ${theme}`;
      await show(page, theme, look);
      const menus = [];
      // Row 4's ••• on each side: the element's two come first in the page.
      for (const at of [0, 2]) {
        await page.locator('.ld-row-more').nth(at).press('Enter');
        await expect(page.getByRole('menuitem')).toBeFocused();
        await expect(page.locator('.ld-menu:visible')).toHaveCSS('transform', 'none');
        await rest(page);
        menus.push([await drawn('ld-menu', at), await drawn('ld-menu-item', at)]);
        await page.keyboard.press('Escape');
        await expect(page.getByRole('menu')).toHaveCount(0);
      }
      expect(menus[0], `menu · ${about}`).toEqual(near(menus[1]));
      const dialogs = [];
      for (const at of [0, 1]) {
        await page.locator('.pair button:text-is("Delete account")').nth(at).press('Enter');
        await expect(page.getByRole('alertdialog')).toBeVisible();
        await expect(page.locator('.ld-dialog:visible')).toHaveCSS('transform', 'none');
        await rest(page);
        // Placed from the window's center, so only sizes and styles count.
        dialogs.push((await Promise.all(['ld-dialog', 'ld-dialog-title', 'ld-dialog-actions', 'ld-dialog-actions .ld-btn'].map((name) => drawn(name, 0)))).flat().map(({ from, ...rest }) => ({ ...rest, right: from[0] })));
        await page.keyboard.press('Escape');
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
      }
      expect(dialogs[0], `dialog · ${about}`).toEqual(near(dialogs[1]));
    }
  }
});

test('the guide’s page passes axe in every theme and look, at rest and with its menu and dialog open', async ({ page }) => {
  test.slow();
  const errors = await open(page, PAGE.replace('</head>', `${LOOK_LINKS}</head>`).replace('<p id="log"', `${MARKUP}<p id="log"`));
  await expect(page.getByRole('heading', { level: 1, name: 'Notifications' })).toBeVisible();
  await page.getByRole('button', { name: /Quiet hours/ }).click();
  for (const look of LOOKS) {
    for (const theme of THEMES) {
      await show(page, theme, look);
      expect(await violations(page), `${look ?? 'lede'} · ${theme}`).toEqual([]);
    }
  }
  for (const theme of THEMES) {
    await page.getByRole('button', { name: 'More actions for Old tablet' }).click();
    await page.keyboard.press('ArrowDown');
    await show(page, theme, null);
    expect(await violations(page), `menu · ${theme}`).toEqual([]);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Turn off all notifications' }).click();
    await show(page, theme, null);
    expect(await violations(page), `dialog · ${theme}`).toEqual([]);
    await page.keyboard.press('Escape');
  }
  expect(errors).toEqual([]);
});

test('the guide’s page works as it says: a summary follows its switch, a menu removes a row and a dialog asks first', async ({ page }) => {
  const errors = await open(page, PAGE);
  const quiet = page.getByRole('button', { name: /Quiet hours/ });
  await expect(quiet).toContainText('Off');
  await expect(page.getByRole('switch', { name: 'Silence at night' })).toBeHidden();
  await quiet.press('Enter');
  await expect(quiet).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('switch', { name: 'Silence at night' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(quiet).toContainText('On, 10 PM to 7 AM');
  await quiet.press('Enter');
  await expect(quiet).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('switch', { name: 'Silence at night' })).toBeHidden();

  await expect(page.getByRole('list').getByRole('listitem')).toHaveCount(4);
  const more = page.getByRole('button', { name: 'More actions for Old tablet' });
  await more.press('Enter');
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
  await page.keyboard.press('r');
  await page.keyboard.press('e');
  await page.keyboard.press('m');
  await expect(page.getByRole('menuitem', { name: 'Remove' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
  await expect(more).toHaveAttribute('aria-expanded', 'false');
  await more.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: 'Remove' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('listitem')).toHaveCount(3);
  await expect(page.getByRole('switch', { name: 'Play a sound' })).toBeFocused();

  const ask = page.getByRole('button', { name: 'Turn off all notifications' });
  await ask.press('Enter');
  const dialog = page.getByRole('alertdialog', { name: 'Turn off all notifications?' });
  await expect(dialog).toHaveAccessibleDescription(/Both devices go quiet/);
  // A critical question starts on the safe answer.
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(ask).toBeFocused();
  await expect(page.getByRole('status')).toHaveText('');
  await ask.press('Enter');
  await dialog.getByRole('button', { name: 'Turn off' }).press('Enter');
  await expect(page.getByRole('status')).toHaveText('All notifications are off.');
  await expect(ask).toBeFocused();
  expect(errors).toEqual([]);
});

test('a pointer opens and closes a menu, and a press outside closes it', async ({ page }) => {
  await open(page, PAGE);
  const more = page.getByRole('button', { name: 'More actions for Old tablet' });
  const menu = page.getByRole('menu');
  await more.click();
  await expect(menu).toBeVisible();
  await more.click();
  await expect(menu).toBeHidden();
  await more.click();
  await expect(menu).toBeVisible();
  await page.getByRole('heading', { level: 1 }).click();
  await expect(menu).toBeHidden();
  await more.click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  await expect(menu).toBeHidden();
  await expect(more).toBeFocused();
});

test('the controls submit, validate and reset with a form', async ({ page }) => {
  await open(page, shell(`<ld-page heading="Form"><form id="f">
    <ld-switch label="Push" name="push" value="yes" checked></ld-switch>
    <ld-switch label="Email" name="email"></ld-switch>
    <ld-segmented label="Digest" name="digest" options="Daily, Weekly" value="Weekly" block></ld-segmented>
    <ld-text-field label="Name" name="who" required></ld-text-field>
    <ld-text-field label="Notes" name="notes" rows="2" value="Hi"></ld-text-field>
  </form></ld-page>`));
  // An attribute that changes later reaches the native control.
  await page.locator('ld-switch').nth(1).evaluate((el) => { el.setAttribute('checked', ''); el.setAttribute('disabled', ''); });
  await expect(page.getByRole('switch', { name: 'Email' })).toBeChecked();
  await expect(page.getByRole('switch', { name: 'Email' })).toBeDisabled();
  await page.locator('ld-switch').nth(1).evaluate((el) => { el.removeAttribute('checked'); el.removeAttribute('disabled'); });
  const values = () => page.locator('form').evaluate((form: HTMLFormElement) => Object.fromEntries(new FormData(form)));
  expect(await values()).toEqual({ push: 'yes', digest: 'Weekly', who: '', notes: 'Hi' });
  expect(await page.locator('form').evaluate((form: HTMLFormElement) => form.checkValidity())).toBe(false);
  await page.getByRole('switch', { name: 'Email' }).click();
  await page.getByRole('radio', { name: 'Weekly' }).press('ArrowLeft');
  await page.getByRole('textbox', { name: 'Name' }).fill('Ada');
  await page.getByRole('textbox', { name: 'Notes' }).fill('Bye');
  expect(await values()).toEqual({ push: 'yes', email: 'on', digest: 'Daily', who: 'Ada', notes: 'Bye' });
  expect(await page.locator('ld-segmented').evaluate((el) => (el as HTMLInputElement).value)).toBe('Daily');
  await page.locator('form').evaluate((form: HTMLFormElement) => form.reset());
  expect(await values()).toEqual({ push: 'yes', digest: 'Weekly', who: '', notes: 'Hi' });
  // The thumb goes back over the option that's checked again.
  const over = () => page.locator('ld-segmented').evaluate((el) => {
    const [thumb, item] = [el.querySelector('.ld-seg-thumb')!, el.querySelector('.ld-seg-item:has(:checked)')!].map((node) => node.getBoundingClientRect());
    return Math.abs(thumb.x - item.x) < 1 && Math.abs(thumb.width - item.width) < 1;
  });
  await expect.poll(over).toBe(true);
});

test('rows, text and options a page adds or changes later take their places', async ({ page }) => {
  const errors = await open(page, shell('<ld-page heading="Hosts"><ld-list heading="Hosts" empty="No hosts yet"></ld-list><ld-segmented label="Range"></ld-segmented></ld-page>'));
  const list = page.locator('ld-list');
  await expect(page.getByText('No hosts yet')).toBeVisible();
  await expect(page.getByRole('list')).toHaveCount(0);
  await list.evaluate((el) => {
    for (const name of ['One', 'Two', 'Three']) {
      const row = document.createElement('ld-row');
      row.setAttribute('heading', name);
      row.innerHTML = `<ld-switch name="${name}"></ld-switch>`;
      el.append(row);
    }
  });
  await expect(page.getByRole('list').getByRole('listitem')).toHaveCount(3);
  await expect(page.getByText('No hosts yet')).toBeHidden();
  await expect(page.getByRole('switch', { name: 'Two' })).toBeVisible();
  // A new heading reaches the row and the name of the control in it.
  await page.locator('ld-row').nth(1).evaluate((el) => el.setAttribute('heading', 'Deux'));
  await expect(page.getByRole('switch', { name: 'Deux' })).toBeVisible();
  // Markup is text in an attribute.
  await page.locator('ld-row').first().evaluate((el) => el.setAttribute('subtitle', '<b>5 & up</b>'));
  await expect(page.getByText('<b>5 & up</b>')).toBeVisible();

  // Focus the reader took away stays away when the row leaves.
  await list.evaluate((el) => { const row = document.createElement('ld-row'); row.setAttribute('heading', 'Gone'); row.innerHTML = '<ld-switch></ld-switch>'; el.append(row); });
  await page.getByRole('switch', { name: 'Gone' }).focus();
  await page.getByRole('heading', { level: 2 }).click();
  await page.locator('ld-row').last().evaluate((el) => el.remove());
  await expect(page.getByRole('listitem')).toHaveCount(3);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);

  // A row that leaves with focus hands it to the next, then the one before, then the heading.
  await page.getByRole('switch', { name: 'Deux' }).focus();
  await page.locator('ld-row').nth(1).evaluate((el) => el.remove());
  await expect(page.getByRole('switch', { name: 'Three' })).toBeFocused();
  await page.locator('ld-row').nth(1).evaluate((el) => el.remove());
  await expect(page.getByRole('switch', { name: 'One' })).toBeFocused();
  await page.locator('ld-row').first().evaluate((el) => el.remove());
  await expect(page.getByRole('heading', { level: 2, name: 'Hosts' })).toBeFocused();
  await expect(page.getByText('No hosts yet')).toBeVisible();

  // innerHTML replaces what the element rendered, so it renders again.
  await list.evaluate((el) => { el.innerHTML = '<ld-row heading="Four" href="#four"></ld-row>'; });
  await expect(page.getByRole('heading', { level: 2, name: 'Hosts' })).toBeVisible();
  await expect(page.getByRole('list').getByRole('link', { name: 'Four' })).toBeVisible();

  await page.locator('ld-segmented').evaluate((el) => { (el as unknown as { options: object[] }).options = [{ value: '1d', label: 'Day' }, { value: '7d', label: 'Week' }]; });
  await page.getByRole('radio', { name: 'Week' }).check();
  expect(await page.locator('ld-segmented').evaluate((el) => (el as HTMLInputElement).value)).toBe('7d');
  await page.locator('ld-segmented').evaluate((el) => el.setAttribute('value', '1d'));
  await expect(page.getByRole('radio', { name: 'Day' })).toBeChecked();
  expect(errors).toEqual([]);
});

test('an element cleared, filled again, moved or added to at its start keeps its shape', async ({ page }) => {
  const errors = await open(page, shell(`<ld-page heading="Hosts"><ld-list heading="Up" empty="None up"><ld-row heading="A"></ld-row></ld-list>
    <ld-disclosure heading="More" open>Old text</ld-disclosure><ld-switch></ld-switch></ld-page>`));
  const list = page.locator('ld-list');
  const rows = () => page.getByRole('list').getByRole('listitem').allTextContents();
  await list.evaluate((el) => { const row = document.createElement('ld-row'); row.setAttribute('heading', 'First'); el.prepend(row); });
  await expect.poll(rows).toEqual(['First', 'A']);
  // Added and moved in one go, before the element has seen the new row.
  await list.evaluate((el) => { const row = document.createElement('ld-row'); row.setAttribute('heading', 'Last'); el.append(row); el.parentElement!.append(el); });
  await expect.poll(rows).toEqual(['First', 'A', 'Last']);
  await list.evaluate((el) => { el.innerHTML = ''; });
  await expect(page.getByRole('heading', { level: 2, name: 'Up' })).toBeVisible();
  await expect(page.getByText('None up')).toBeVisible();

  await page.locator('ld-disclosure').evaluate((el) => { el.innerHTML = 'New text'; });
  await expect(page.getByText('New text')).toBeVisible();
  await expect(page.getByText('Old text')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 3 })).toHaveCount(1);

  await page.locator('ld-switch').evaluate((el) => el.setAttribute('label', 'Later'));
  await expect(page.getByRole('switch', { name: 'Later' })).toBeVisible();

  await page.locator('ld-page').evaluate((el) => { el.innerHTML = '<p>All new</p>'; });
  await expect(page.getByText('All new')).toBeVisible();
  await expect(page.getByRole('heading')).toHaveText(['Hosts']);
  expect(errors).toEqual([]);
});

test('a dialog that a row’s menu opens gives focus back to the row, or to its neighbor once the row is gone', async ({ page }) => {
  await open(page, shell(`<ld-page heading="Hosts"><ld-list>
      <ld-row heading="One"><ld-menu><button hidden>Pin</button><button class="ask">Remove</button></ld-menu></ld-row>
      <ld-row heading="Two"><ld-menu><button>Remove</button></ld-menu></ld-row>
    </ld-list><ld-alert-dialog heading="Remove it?" confirm="Remove"></ld-alert-dialog><button>After</button></ld-page>
    <script type="module">
      const dialog = document.querySelector('ld-alert-dialog');
      document.querySelector('.ask').addEventListener('click', () => dialog.show());
      dialog.addEventListener('confirm', () => document.querySelector('ld-row').remove());
    </script>`));
  const one = page.getByRole('button', { name: 'More actions for One' });
  for (const answer of ['Cancel', 'Remove']) {
    await one.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Remove' })).toBeFocused();
    await page.keyboard.press('Enter');
    await page.getByRole('alertdialog').getByRole('button', { name: answer }).click();
    await expect(answer === 'Cancel' ? one : page.getByRole('button', { name: 'More actions for Two' })).toBeFocused();
  }
  // This list has no heading, so after its last row focus moves on to what follows it.
  await page.locator('ld-row').evaluate((el) => el.remove());
  await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
});

test('an inline handler runs once, plain disclosures keep their line, and a menu outside a row shows', async ({ page }) => {
  await open(page, shell(`<ld-page heading="Odds"><ld-switch label="Push" onchange="window.ran = (window.ran ?? 0) + 1"></ld-switch>
    <div class="ld-card"><ld-disclosure heading="A" variant="plain">a</ld-disclosure><ld-disclosure heading="B" variant="plain">b</ld-disclosure></div>
    <p id="p">Before</p><ld-alert-dialog heading="Sure?"></ld-alert-dialog><p id="q">After</p><ld-menu label="Page actions"><button>Print</button></ld-menu></ld-page>`));
  await page.getByRole('switch', { name: 'Push' }).click();
  expect(await page.evaluate(() => (window as unknown as { ran: number }).ran)).toBe(1);
  const second = page.locator('ld-disclosure').nth(1);
  await expect(second).toHaveCSS('margin-top', '0px');
  await expect(second).not.toHaveCSS('border-top-width', '0px');
  await expect(page.getByRole('button', { name: 'Page actions' })).toHaveCSS('opacity', '1');
  const gap = await page.evaluate(() => document.querySelector('#q')!.getBoundingClientRect().top - document.querySelector('#p')!.getBoundingClientRect().bottom);
  expect(Math.round(gap)).toBe(24);
});

test('a menu stays open through a scroll that leaves its trigger in place, and closes when the trigger moves', async ({ page }) => {
  await open(page, shell('<ld-page heading="Menu"><ld-menu label="Page actions"><button>Print</button></ld-menu><p style="height: 200vh">Long</p></ld-page>'));
  const trigger = page.getByRole('button', { name: 'Page actions' });
  const menu = page.getByRole('menu');
  await trigger.press('Enter');
  // Safari's late report of the scroll that brought the trigger into view.
  await page.evaluate(() => document.dispatchEvent(new Event('scroll')));
  await rest(page);
  await expect(menu).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Print' })).toBeFocused();
  await page.evaluate(() => window.scrollBy(0, 40));
  await expect(menu).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('the page takes the reader’s theme and contrast, and then the one a viewer sets', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, shell('<ld-page heading="Theme"></ld-page>'));
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light', contrast: 'more' });
  await expect(root).toHaveAttribute('data-theme', 'light-hc');
  await root.evaluate((el) => { el.dataset.theme = 'dark'; });
  await expect(root).toHaveAttribute('data-theme', 'dark-hc');
  await page.emulateMedia({ colorScheme: 'light', contrast: 'no-preference' });
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await root.evaluate((el) => { delete el.dataset.theme; });
  await expect(root).toHaveAttribute('data-theme', 'light');
  // Moving the page isn't a choice of theme, and choosing the one that shows is.
  await page.locator('ld-page').evaluate((el) => document.body.append(el));
  await page.emulateMedia({ colorScheme: 'dark', contrast: 'no-preference' });
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await root.evaluate((el) => { el.dataset.theme = 'dark'; });
  await page.emulateMedia({ colorScheme: 'light', contrast: 'no-preference' });
  await expect.poll(() => page.evaluate(() => matchMedia('(prefers-color-scheme: light)').matches)).toBe(true);
  await expect(root).toHaveAttribute('data-theme', 'dark');
});

test('without the script, a heading and a label still read and a switch still switches', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.route('**/lede-elements-test.html', (route) => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><html lang="en" data-theme="light"><head><title>Plain</title><link rel="stylesheet" href="/r/lede.css"></head><body><main class="ld-theme">
      <ld-row heading="Phone"></ld-row>
      <label class="ld-switch"><span class="ld-switch-label">Push</span><span class="ld-switch-box"><input type="checkbox" role="switch" class="ld-switch-input"><span class="ld-switch-track" aria-hidden="true"><span class="ld-switch-knob"></span></span></span></label>
    </main></body></html>`,
  }));
  await page.goto(`${test.info().project.use.baseURL}/lede-elements-test.html`);
  await expect(page.getByText('Push')).toBeVisible();
  const style = (selector: string, name: string, pseudo?: string) => page.locator(selector).evaluate((el, [n, p]) => getComputedStyle(el, p).getPropertyValue(n!), [name, pseudo]);
  expect(await style('ld-row', 'content', '::before')).toBe('"Phone"');
  const off = await style('.ld-switch-track', 'background-color');
  await page.getByText('Push').click();
  await expect(page.getByRole('switch', { name: 'Push' })).toBeChecked();
  await expect.poll(() => style('.ld-switch-track', 'background-color')).not.toBe(off);
  await context.close();
});
