---
type: Guide
title: HTML pages and artifacts
description: Lede with no build step, for a plain HTML page or a Claude artifact. The files, a page to start from, the themes, the rules and every component's props and markup.
resource: https://lede.cloudcompute.com/integrations#html
lede_version: 0.10.0
---

# Lede in an HTML page or artifact

Lede 0.10.0 as plain files a page links: one stylesheet with every token, component and block, and one script
with the live components. A page needs no build step, no npm and no Tailwind. A React app installs from the registry
instead, as https://lede.cloudcompute.com/overview.md says.

Every file is at `https://cdn.jsdelivr.net/npm/lede-design@0.10.0/<file>`, from the npm package `lede-design` on jsDelivr, and at `https://lede.cloudcompute.com/r/v0.10.0/<file>` on
Lede's site. A release's files never change.

| File | Size | What it is |
| --- | --- | --- |
| `lede.css` | 139 KB | Every token in four themes, every component and block. Enough for a page on its own. |
| `lede-broadsheet.css`, `lede-brutal.css`, `lede-skeuo.css` | | A look: `broadsheet`, `brutal` and `skeuo`. Load one after `lede.css` and set `data-look` beside `data-theme`. |
| `react.js`, `react-dom.js` | 187 KB | React 19.2.8's production builds, assigning `window.React` and `window.ReactDOM`. |
| `lede.js` | 562 KB | Every component, block and flow as `window.Lede`, on that React. |
| `lede-copy.js` | 7 KB | Copy buttons on CodeBlock markup, with no React. `lede.js` does the same. |
| `html.md` | | This file: how to build a page, the rules, and each component's markup. |

Most pages need only `lede.css` and the markup below. Add the three scripts when the page needs a
component to work, such as a switch that toggles or a flow with its screens.

## A page

Link the stylesheet, wrap the page in `ld-theme` and set the theme on `<html>`. This page follows the reader's light,
dark and contrast settings:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Weekly review</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/lede-design@0.10.0/lede.css">
  <script>
    // Lede's four themes, picked from the reader's settings. ThemeProvider does this in React.
    const theme = () => {
      const dark = matchMedia('(prefers-color-scheme: dark)').matches;
      const more = matchMedia('(prefers-contrast: more)').matches;
      document.documentElement.dataset.theme = (dark ? 'dark' : 'light') + (more ? '-hc' : '');
    };
    theme();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
    matchMedia('(prefers-contrast: more)').addEventListener('change', theme);
  </script>
</head>
<body style="margin:0">
  <div class="ld-theme" data-surface="grouped" style="min-height:100dvh; padding: var(--space-6) var(--space-4)">
    <main style="max-width: 640px; margin: 0 auto; display: grid; gap: var(--space-6)">
      <header class="ld-page-header">
        <div class="ld-page-header-row">
          <div class="ld-page-header-text">
            <h1 class="text-large-title ld-page-title">Weekly review</h1>
            <p class="ld-page-summary">2 decisions need you by Thursday</p>
          </div>
        </div>
      </header>
      <!-- Lede components here: copy each one's HTML from this file. -->
    </main>
  </div>
</body>
</html>
```

- **Theme.** `data-theme` takes `light`, `dark`, `light-hc` or `dark-hc`, on `<html>` or on any element with
  `ld-theme`.
- **Look.** Load `lede-<look>.css` after `lede.css` and set `data-look="<look>"` on the element with `data-theme`. A
  look's fonts come from Google Fonts.
- **Accent.** Set `--primary` on the `ld-theme` element to a preset: `style="--primary: var(--preset-teal)"`. The
  presets are blue, indigo, teal, green, orange, pink and graphite, each tuned for contrast in every theme.
- **Shape.** `data-shape="soft"` (22px), `"crisp"` (12px) or `"square"` (4px) on an element with `data-theme` sets
  `--radius`, and every corner follows.
- **Density.** `data-density="regular"`, `"compact"` or `"touch"` beside `data-theme` sets control heights and hit
  areas.
- **Type.** Each type style is a class: `text-large-title`, `text-title-1` … `text-body`, `text-footnote`,
  `text-caption-2`.
- **Your own CSS.** Use Lede's tokens by name, such as `var(--primary)`, `var(--space-4)` and `var(--radius-md)`, in
  place of your own colors and sizes.

## Live components

Load the scripts in this order, after the stylesheet, and mount inside the `ld-theme` element:

```html
<div class="ld-theme" data-surface="grouped"><div id="app"></div></div>
<script src="https://cdn.jsdelivr.net/npm/lede-design@0.10.0/react.js"></script>
<script src="https://cdn.jsdelivr.net/npm/lede-design@0.10.0/react-dom.js"></script>
<script src="https://cdn.jsdelivr.net/npm/lede-design@0.10.0/lede.js"></script>
<script>
  const h = React.createElement;
  const { Disclosure, Switch } = window.Lede;
  function Alerts() {
    const [on, setOn] = React.useState(true);
    return h(Disclosure, { title: 'Alerts', summary: on ? 'Push on' : 'Push off' },
      h(Switch, { label: 'Push alerts', checked: on, onCheckedChange: setOn }));
  }
  ReactDOM.createRoot(document.getElementById('app')).render(h(Alerts));
</script>
```

Each component's React sample below runs as it is once its imports read from `window.React` and `window.Lede`. Don't
load another React beside these: two Reacts on one page break hooks. Every link Lede renders is an `<a>`; give
`LinkProvider` a component to route them yourself.

## Code a reader can copy

Show code, commands and logs as CodeBlock markup, a `<figure class="ld-code">` around a `<pre class="ld-code-pre">`,
and add `lede-copy.js`, or `lede.js` if the page loads it anyway:

```html
<figure class="ld-code">
  <figcaption class="ld-code-title">Install</figcaption>
  <pre class="ld-code-pre"><code>npm install lede-design</code></pre>
</figure>
<script src="https://cdn.jsdelivr.net/npm/lede-design@0.10.0/lede-copy.js"></script>
```

Each block gets a copy button in its top corner, shown on hover, on keyboard focus and always on a touch screen. It
copies the block's text and says "Copied"; where the page may not write the clipboard, as in some sandboxed frames, it
selects the text and says which keys copy it. `data-copy="off"` on a `<figure>` leaves it without one. The script adds
buttons when the page loads; after adding blocks, call `Lede.enhanceCodeBlocks()`. Without the script a block has no
button rather than one that does nothing.


## In a Claude artifact

An artifact page loads stylesheets and scripts only from itself and a few CDNs, jsDelivr among them. So the links
above, to `cdn.jsdelivr.net`, work in an artifact as they are, and links to Lede's own site don't. Where an artifact
can't load from a CDN either, carry the files as its own: publish them beside `index.html` and link them by relative
path, or put the contents of `lede.css` in a `<style>` element.

Either way, wrap the page in `ld-theme` and pick the theme with the script under A page.

## Rules

- **Semantic HTML first.** Use the native element when there is one: `<button>`, `<a href>`, `<fieldset>`, `<nav>`,
  `<section>` with a heading, `<ul>`. Navigation is a link and an action is a button. Never `div role="button"`, and
  never put one interactive element inside another.
- **One `h1` per screen**, in the page header. Every region has a name, and headings don't skip a level.
- **Takeaway first.** Every screen, section and row leads with what it means: a page summary, a list summary, a row's
  value. Affordances are quiet (a chevron in `--muted-foreground`, a count) and appear where they're used. A swipe or a
  shortcut always has a visible twin. Nothing opens on its own.
- **Hierarchy.** Glass and `--shadow-float` only on controls that float over content. One filled button per view.
- **Tokens only.** No raw colors or radii. In shadcn naming `--primary` is the brand hue and `--accent` is the subtle
  hover surface. Text on a tinted fill uses `--ld-primary-on-tint`.
- **Concentric corners.** A child's radius is its parent's minus the padding between them: `--radius-xl` 30,
  `--radius-lg` 22, `--radius-md` 14, `--radius-sm` 10, `--radius-xs` 6 at the default shape. Anything pressable is a
  capsule.
- **Contrast.** 4.5:1 for text and 3:1 for UI marks in light and dark; text rises to 7:1 in the `-hc` themes. Status
  always has a word or an icon with its color.
- **Reader settings.** Follow `prefers-color-scheme`, `prefers-contrast`, `prefers-reduced-motion` and
  `prefers-reduced-transparency`. The stylesheet handles motion and transparency; the page picks the theme.
- **Copy.** Sentence case. A button starts with a verb and names the outcome. A summary leads with the number or the
  state ("2 decisions need you by Thursday"). An error says how to fix it. US English, no emoji.

## Foundations

- **Color.** One interactive hue, `--primary`, on neutral surfaces. `--background-grouped` sits behind grouped
  content, `--card` raises it and `--muted` nests inside a card. `--muted-foreground` carries summaries and values.
  `--destructive`, `--success` and `--warning` mean a state and always come with a word.
- **Type.** The platform's system face, set in rem so it follows the reader's text size. A 17px body; `caption-2` at
  11px is the floor.
- **Space.** A 4px grid, with 2px and 6px half steps inside one control.
- **Motion.** Springs for things that move, eases for things that fade. Under reduced motion every duration is 1ms.

| Token | Value | Use |
| --- | --- | --- |
| `--duration-standard` | `240ms` | Most motion: a press, a disclosure opening, a menu, a switch, a row settling after a swipe. |
| `--duration-quick` | `150ms` | Motion in data views, with `easing-standard` so it doesn’t overshoot: a collapsible Table’s chevron turning, a Checkbox filling. |
| `--duration-pulse` | `1.4s` | Half of a skeleton’s pulse. The pulse is off under reduced motion. |
| `--easing-standard` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Decelerates and stops without overshoot: fades, color changes, heights and motion in data views. |
| `--easing-spring` | `cubic-bezier(0.34, 1.4, 0.64, 1)` | Overshoots a little, then settles: a pressed button, the switch knob, a chevron turning, a row after a swipe. |
| `--scale-pressed` | `0.96` | How far a pressed Button shrinks, and the scale a Menu grows from. |

## Flows, blocks and components

Each one below has its props, its variants and states with their HTML, what a keyboard and a screen reader meet,
a React sample, and the markup that sample renders. Reach for a flow first: a flow is a whole screen built from the
blocks and components. Then a layout block (AppShell, WorkbenchShell) and the blocks inside it, then components.

The markup is what each component renders before its script runs. A control that changes, such as a Switch, a
SegmentedControl or a Disclosure, works and is named for a screen reader only once it's mounted from `lede.js`; its
markup alone shows how it looks. Each component's ids start with its name, so markup from several components can share
a page. To use one component's markup twice, change the second copy's ids and the attributes that point to them, such
as `aria-labelledby` and `for`.

- **Flows:** DailyBriefFlow · InboxFlow · OnboardingFlow · ProfileFlow · SettingsFlow
- **Blocks:** AccentPicker · AppShell · EmptyState · FormSection · MasterDetail · PageHeader · StepIndicator · SummaryCard · Page · AgentChanges · Chat · StatusList · WorkbenchShell · DataTable · useServerRows
- **Components:** ThemeProvider · Button · SegmentedControl · Switch · TextField · SearchField · Avatar · Card · ListGroup · CodeBlock · AlertDialog · StatusText · Disclosure · GlassBar · Checkbox · Table
- **Generated UI:** SpecView

## Flows

### DailyBriefFlow

A hero flow for a daily brief: the day's summary, then cards that link onward, then sections that open in place to their rows.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `string` |  |  |
| `summary` (required) | `string` |  | The day in one line, such as "2 decisions need you · 3 meetings". |
| `actions` | `React.ReactNode` |  |  |
| `cards` (required) | `Omit<SummaryCardProps, 'headingLevel'>[]` |  | Three to five glanceable cards, each a link to its next level. |
| `sections` (required) | `BriefSection[]` |  | Sections that open in place. |

#### Accessibility

- Hero flow: the daily brief. Level 1 is the page summary. Level 2 is the cards, each a link, and the section summaries. Level 3 is the rows inside an opened section, and level 4 the screen a row links to.
- Renders a `<main>`, with `<h1>` and `<h2>` and `<h3>`.
- ARIA it sets: `aria-labelledby`, `aria-expanded`.
- `<button>`: Tab reaches it; Enter and Space press it.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { Page } from '@/components/lede/blocks/page';
import { DailyBriefFlow } from '@/components/lede/flows/daily-brief';

// A flow brings no gutter of its own: put it in Page, or in AppShell's main region.
export function TodayScreen() {
  return (
    <Page render={<main />}>
      <DailyBriefFlow
        title="Today"
        summary="2 meetings, 1 thing due"
        cards={[{ title: 'Next', summary: 'Design review at 3 PM' }]}
        sections={[
          {
            id: 'due',
            title: 'Due',
            summary: '1 thing',
            items: [{ id: 'q4', title: 'Q4 budget', value: 'Today' }],
          },
        ]}
      />
    </Page>
  );
}
```

#### HTML

With scripts, `window.Lede.DailyBriefFlow` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<main class="ld-page ld-stack-lg ld-page-flow ld-page-inset">
  <div class="ld-flow">
    <header class="ld-page-header">
      <div class="ld-page-header-row">
        <div class="ld-page-header-text">
          <h1 tabindex="-1" class="text-large-title ld-page-title">Today</h1>
          <p class="ld-page-summary">2 meetings, 1 thing due</p>
        </div>
      </div>
    </header>
    <section aria-labelledby="_daily-brief-R_0_">
      <h2 id="_daily-brief-R_0_" class="ld-sr-only">At a glance</h2>
      <ul class="ld-summary-grid">
        <li>
          <article class="ld-summary-card">
            <h3 class="ld-summary-title">Next</h3>
            <p class="ld-summary-text">Design review at 3 PM</p>
          </article>
        </li>
      </ul>
    </section>
    <section data-closed="" class="ld-disc">
      <h2 class="ld-disc-heading"><button type="button" tabindex="0" aria-expanded="false" class="ld-disc-head"><span class="ld-disc-text"><span class="ld-disc-title">Due</span><span class="ld-disc-summary">1 thing</span></span><svg class="ld-disc-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></button></h2>
      <div data-closed="" data-starting-style="" hidden="" id="base-ui-_daily-brief-R_f_" style="--collapsible-panel-height:auto;--collapsible-panel-width:auto" class="ld-disc-panel">
        <div class="ld-disc-body">
          <section class="ld-list">
            <ul class="ld-list-body">
              <li class="ld-row-wrap">
                <div class="ld-row"><span class="ld-row-primary"><span class="ld-row-main"><span class="ld-row-title">Q4 budget</span></span><span class="ld-row-value">Today</span></span></div>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </section>
  </div>
</main>
```

### InboxFlow

A hero flow from a message list to the open message: row actions in a ••• menu and a swipe, bulk actions in a Select mode and threads that open on their latest message. It shows the last action's outcome with an optional Undo, and says so when a linked message is gone.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `messages` (required) | `InboxMessage[]` |  |  |
| `selectedId` | `string` |  | The open message, from the route. |
| `hrefFor` (required) | `(id: string) => string` |  |  |
| `listHref` (required) | `string` |  | Where Back goes on narrow screens. |
| `onArchive` (required) | `(ids: string[]) => void` |  |  |
| `onDelete` (required) | `(ids: string[]) => void` |  |  |
| `onReply` | `(id: string) => void` |  |  |
| `notice` | `InboxNotice` |  | Shown under the header and announced politely. The flow never dismisses it: pass `undefined` to clear it. |
| `notFound` | `{ title: string; description?: string }` |  | What the detail says when `selectedId` names no message in `messages`, such as one archived since its link was made. Pass it once `messages` has loaded. Without it, an unknown `selectedId` reads as nothing selected. |
| `locale` | `string` |  | A BCP 47 tag, such as `'en-US'`, for every count the flow shows, the selection's included. Default: the browser's locale. |

#### Accessibility

- Hero flow: list → detail. Rows summarize a message (sender, subject, first line, date and the size of a thread), and the detail opens on its own URL. A thread is a Disclosure per message, newest first, with only the latest open. Row actions follow progressive disclosure: a ••• menu (revealed on hover and focus, always shown on a touch screen), a swipe on touch and the same actions on the opened message. Bulk actions appear only after "Select".
- Renders a `<main>`, with `<h1>` and `<h2>`.
- Roles: `status`.
- ARIA it sets: `aria-label`, `aria-labelledby`, `aria-haspopup`, `aria-expanded`, `aria-live`.
- `<button>`: Tab reaches it; Enter and Space press it.
- `<a href>`: Tab reaches it; Enter follows it.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { useState } from 'react';
import { Page } from '@/components/lede/blocks/page';
import { InboxFlow, type InboxMessage } from '@/components/lede/flows/inbox';

// A flow brings no gutter of its own: put it in Page, or in AppShell's main region. The open message's id comes from
// the route, so each message has its own URL and Back returns to the list.
export function InboxScreen({ initial, openId }: { initial: InboxMessage[]; openId?: string }) {
  const [messages, setMessages] = useState(initial);
  const remove = (ids: string[]) => setMessages((all) => all.filter((m) => !ids.includes(m.id)));
  return (
    <Page render={<main />} width="full">
      <InboxFlow
        messages={messages}
        selectedId={openId}
        hrefFor={(id) => `/inbox/${id}`}
        listHref="/inbox"
        onArchive={remove}
        onDelete={remove}
      />
    </Page>
  );
}
```

#### HTML

With scripts, `window.Lede.InboxFlow` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<main class="ld-page ld-stack-lg ld-page-inset">
  <div class="ld-md">
    <section class="ld-md-list" aria-label="Inbox">
      <header class="ld-page-header">
        <div class="ld-page-header-row">
          <div class="ld-page-header-text">
            <h1 tabindex="-1" class="text-large-title ld-page-title">Inbox</h1>
            <p class="ld-page-summary">1 unread of 2</p>
          </div>
          <div class="ld-page-actions"><button type="button" class="ld-btn ld-btn-gray ld-btn-sm">Select</button></div>
        </div>
      </header>
      <section class="ld-list" aria-labelledby="_inbox-R_d_">
        <header class="ld-list-header">
          <h2 id="_inbox-R_d_" class="ld-list-title">Messages</h2>
          <p class="ld-list-summary">1 unread</p>
        </header>
        <ul class="ld-list-body">
          <li class="ld-row-wrap ld-row-lead ld-inbox-row" data-row-id="m1">
            <div class="ld-row" style="transform:translateX(0px)"><a class="ld-row-primary ld-row-target" href="/inbox/m1"><span class="ld-row-leading" aria-hidden="true"><span class="ld-unread-dot"></span></span><span class="ld-row-main"><span class="ld-row-title"><span class="ld-sr-only">Unread: </span>Q4 budget</span><span class="ld-row-subtitle">Ari Chen · Finance needs the revised numbers by Thursday.</span></span><span class="ld-row-value"><span class="ld-inbox-date"><time dateTime="2026-11-12T09:41">9:41 AM</time></span></span></a><button type="button" tabindex="0" aria-haspopup="menu" aria-expanded="false" id="base-ui-_inbox-R_3cbdd_" aria-label="More actions for Q4 budget" class="ld-row-more"><svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="4" cy="10" r="1.6"></circle><circle cx="10" cy="10" r="1.6"></circle><circle cx="16" cy="10" r="1.6"></circle></svg></button><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
            <div class="ld-row-actions" aria-hidden="true"><button type="button" class="ld-row-action ld-row-action-neutral">Archive</button><button type="button" class="ld-row-action ld-row-action-critical">Delete</button></div>
          </li>
          <li class="ld-row-wrap ld-row-lead ld-inbox-row" data-row-id="m2">
            <div class="ld-row" style="transform:translateX(0px)"><a class="ld-row-primary ld-row-target" href="/inbox/m2"><span class="ld-row-leading" aria-hidden="true"><span></span></span><span class="ld-row-main"><span class="ld-row-title">Launch date</span><span class="ld-row-subtitle">Hana Sato · Two dates work for marketing.</span></span><span class="ld-row-value"><span class="ld-inbox-date"><time dateTime="2026-11-10T14:05">Tue</time></span></span></a><button type="button" tabindex="0" aria-haspopup="menu" aria-expanded="false" id="base-ui-_inbox-R_3cbld_" aria-label="More actions for Launch date" class="ld-row-more"><svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="4" cy="10" r="1.6"></circle><circle cx="10" cy="10" r="1.6"></circle><circle cx="16" cy="10" r="1.6"></circle></svg></button><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
            <div class="ld-row-actions" aria-hidden="true"><button type="button" class="ld-row-action ld-row-action-neutral">Archive</button><button type="button" class="ld-row-action ld-row-action-critical">Delete</button></div>
          </li>
        </ul>
      </section>
      <p class="ld-sr-only" role="status" aria-live="polite"></p>
    </section>
    <section class="ld-md-detail" aria-label="Open message">
      <section class="ld-empty">
        <h2 class="text-title-3 ld-empty-title">Nothing open</h2>
        <p class="ld-empty-text">Choose a message to read it here.</p>
      </section>
    </section>
  </div>
</main>
```

### OnboardingFlow

A hero flow for a three-step sign-up that runs on Enter: native forms with inline errors, a review of every answer and a done screen.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `productName` | `string` |  | Names the product on the done step when the person turned the brief off: "{productName} is ready when you are." Without it, that line reads "Everything is ready when you are." |
| `step` | `number` |  | Controlled step, from 0 to 3, where 3 is done, such as one read from the URL. Uncontrolled when omitted. |
| `onStepChange` | `(step: number) => void` |  |  |
| `onAccentPreview` | `(accent: Preset) => void` |  | Called with each accent as it's chosen, so the page can preview it. |
| `onComplete` (required) | `(data: OnboardingData) => void \| Promise<void>` |  | Saves the answers, the name and email trimmed, when the person presses Finish. Return the save's promise: Review stays up, with Finish pending, until it settles. It resolves to the done step, and a rejection or a throw stays on Review with an inline error that shows the message when it's an `Error` with one, or asks the person to try again. A save that settles after the step changed, such as by the browser's Back, moves nothing. A callback that returns nothing asks for the done step at once, and Finish stays spent until the step changes, so a controlled `step` that stays on Review leaves it pending. |
| `doneHref` (required) | `string` |  | Where "Get started" goes after finishing. |
| `defaultValue` | `Partial<OnboardingData>` |  | The answers the flow starts from, read once on mount. |
| `onValueChange` | `(value: OnboardingData) => void` |  | Called with all the answers after each change, the name and email trimmed. It isn't called on mount. To keep the answers, such as across a reload, store them and pass them back as `defaultValue`. |
| `focusFields` | `boolean` | `true` | Arriving at Account puts the cursor in its first field that needs input. Default `true`. Pass `false` when the person's last input was a touch: there the on-screen keyboard would cover the step before it's read, so the step lands on its h1. A Review row still opens the field it names. |

#### Accessibility

- Hero flow: sign-up in three steps. A native `<form>` per step, named by its `<h1>`, so Enter moves on from every step: each lands where the person acts next. Account puts the cursor in its first field that needs input, Preferences lands on the chosen accent, Review on Finish and the last screen on Get started. Errors say how to fix them. Review states every choice so the person decides from the summary, and each of its rows opens the control it names.
- Renders a `<main>`, with `<h1>`.
- Roles: `group`.
- ARIA it sets: `aria-label`, `aria-current`, `aria-labelledby`.
- `<button>`: Tab reaches it; Enter and Space press it.
- Text field: its `<label>` names it, and the hint or error is its description.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { Page } from '@/components/lede/blocks/page';
import { OnboardingFlow, type OnboardingData } from '@/components/lede/flows/onboarding';

// A flow brings no gutter of its own: put it in Page, or in AppShell's main region.
export function WelcomeScreen({ onDone }: { onDone: (data: OnboardingData) => void }) {
  return (
    <Page render={<main />} width="narrow">
      <OnboardingFlow productName="Daybook" onComplete={onDone} doneHref="/" />
    </Page>
  );
}
```

#### HTML

With scripts, `window.Lede.OnboardingFlow` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<main class="ld-page ld-stack-lg ld-page-narrow ld-page-inset">
  <div class="ld-flow ld-flow-narrow">
    <div role="group" class="ld-steps" aria-label="Progress">
      <p class="ld-steps-summary">Step 1 of 3 · Account</p>
      <ol class="ld-steps-list">
        <li class="ld-step" data-state="current" aria-current="step"><span class="ld-step-mark" aria-hidden="true">1</span><span>Account</span></li>
        <li class="ld-step" data-state="upcoming"><span class="ld-step-mark" aria-hidden="true">2</span><span>Preferences</span></li>
        <li class="ld-step" data-state="upcoming"><span class="ld-step-mark" aria-hidden="true">3</span><span>Review</span></li>
      </ol>
    </div>
    <form aria-labelledby="_onboarding-R_0_-title" noValidate="">
      <header class="ld-page-header">
        <div class="ld-page-header-row">
          <div class="ld-page-header-text">
            <h1 tabindex="-1" class="text-large-title ld-page-title"><span id="_onboarding-R_0_-title">Create your account</span></h1>
            <p class="ld-page-summary">Two details, then you’re in.</p>
          </div>
        </div>
      </header>
      <fieldset class="ld-form-section">
        <legend class="ld-form-legend">About you</legend>
        <div class="ld-form-body">
          <div class="ld-field"><label id="base-ui-_onboarding-R_3fl_" for="base-ui-_onboarding-R_fl_" class="ld-field-label">Name</label><input id="base-ui-_onboarding-R_fl_" autoComplete="name" enterKeyHint="next" required="" class="ld-field-input" value=""/></div>
          <div class="ld-field"><label id="base-ui-_onboarding-R_3nl_" for="base-ui-_onboarding-R_nl_" class="ld-field-label">Email</label><input id="base-ui-_onboarding-R_nl_" type="email" autoComplete="email" inputMode="email" enterKeyHint="next" required="" class="ld-field-input" value=""/>
            <p id="base-ui-_onboarding-R_7nl_" class="ld-field-hint">We’ll send your brief here.</p>
          </div>
        </div>
      </fieldset>
      <div class="ld-flow-actions"><button type="submit" class="ld-btn ld-btn-filled ld-btn-lg">Continue</button></div>
    </form>
  </div>
</main>
```

### ProfileFlow

A hero flow for a profile: who this is, then the details, edited on the same page. A save is announced, and a failed save keeps the edits with an inline error.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `Profile` |  |  |
| `onSave` (required) | `(next: Profile) => void \| Promise<void>` |  | Saves the edits. A returned promise keeps the form read-only until it settles. If it rejects, the edits stay and an inline error shows the rejection's message when it's an `Error` with one, or asks the person to try again. Throw an `Error` worded for the person: a fetch failure's own message, such as "Failed to fetch", shows as it is. It's called with every field as the form holds it, so a `value` that changed while the form was open, such as from another tab, is overwritten by the edits. |
| `back` | `{ href: string; label: string }` |  | Back link, such as `{ href: '/settings', label: 'Settings' }`. |

#### Accessibility

- Hero flow: who this is, then the details, with editing one button away on the same page. A native `<form>` (Enter saves), with errors that say how to fix them and focus moved in and back out. A save is announced through a status region that is already in the page. A failed save keeps the form open with the person's edits.
- Renders a `<main>`, with `<h1>` and `<h2>`.
- Roles: `img`, `status`.
- ARIA it sets: `aria-label`, `aria-labelledby`.
- `<button>`: Tab reaches it; Enter and Space press it.
- `<a href>`: Tab reaches it; Enter follows it.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { useState } from 'react';
import { Page } from '@/components/lede/blocks/page';
import { ProfileFlow, type Profile } from '@/components/lede/flows/profile';

// A flow brings no gutter of its own: put it in Page, or in AppShell's main region.
export function ProfileScreen() {
  const [profile, setProfile] = useState<Profile>({ name: 'Ada Lovelace', email: 'ada@example.com' });
  return (
    <Page render={<main />} width="narrow">
      <ProfileFlow value={profile} onSave={setProfile} back={{ href: '/settings', label: 'Settings' }} />
    </Page>
  );
}
```

#### HTML

With scripts, `window.Lede.ProfileFlow` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<main class="ld-page ld-stack-lg ld-page-narrow ld-page-inset">
  <div class="ld-flow ld-flow-narrow">
    <header class="ld-page-header"><a class="ld-back" href="/settings"><svg viewBox="0 0 8 14" width="8" height="14" fill="none" aria-hidden="true"><path d="M6.5 1.5 1.5 7l5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>Settings</a>
      <div class="ld-page-header-row">
        <div class="ld-page-header-lead"><span aria-hidden="true"><span class="ld-avatar ld-avatar-lg" role="img" aria-label="Ada Lovelace">AL</span></span>
          <div class="ld-page-header-text">
            <h1 tabindex="-1" class="text-large-title ld-page-title">Ada Lovelace</h1>
            <p class="ld-page-summary">Add a role, a location and a short bio to complete your profile</p>
          </div>
        </div>
        <div class="ld-page-actions"><button type="button" class="ld-btn ld-btn-gray">Edit profile</button></div>
      </div>
    </header>
    <div class="ld-profile-status" role="status"></div>
    <section class="ld-list ld-profile-details" aria-labelledby="_profile-R_3_">
      <header class="ld-list-header">
        <h2 id="_profile-R_3_" class="ld-list-title">Details</h2>
      </header>
      <ul class="ld-list-body">
        <li class="ld-row-wrap">
          <div class="ld-row"><span class="ld-row-primary"><span class="ld-row-main"><span class="ld-row-title">Email</span><span class="ld-row-subtitle">ada@example.com</span></span></span></div>
        </li>
        <li class="ld-row-wrap">
          <div class="ld-row"><span class="ld-row-primary"><span class="ld-row-main"><span class="ld-row-title">Location</span><span class="ld-row-subtitle">Not added</span></span></span></div>
        </li>
        <li class="ld-row-wrap">
          <div class="ld-row"><span class="ld-row-primary"><span class="ld-row-main"><span class="ld-row-title">Short bio</span><span class="ld-row-subtitle">Not added</span></span></span></div>
        </li>
      </ul>
    </section>
  </div>
</main>
```

### SettingsFlow

A hero flow for settings: SettingsFlow lists grouped settings, each with its value or a switch, and AppearanceFlow is a screen for scheme, accent, corners and accessibility that reports each choice as it's made.

#### SettingsFlow props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` |  |  |
| `summary` | `string` |  |  |
| `groups` (required) | `SettingsGroup[]` |  |  |

#### AppearanceFlow props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `AppearancePrefs` |  |  |
| `onValueChange` (required) | `(next: AppearancePrefs) => void` |  | Called with the whole new set on each change. |
| `back` | `{ href: string; label: string }` |  |  |

#### Accessibility

- Hero flow, level 1: grouped settings. Every row states its current value, so nothing needs opening to be known.
- Hero flow, level 2: appearance. Each change applies as it's made, with no Save, and the header states the result.
- Renders a `<main>`, with `<h1>` and `<h2>`.
- Roles: `switch`.
- ARIA it sets: `aria-labelledby`, `aria-checked`, `aria-label`.
- `<a href>`: Tab reaches it; Enter follows it.
- `role="switch"`: Space toggles it, and its state is read as on or off.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { useState } from 'react';
import { Page } from '@/components/lede/blocks/page';
import { SettingsFlow } from '@/components/lede/flows/settings';

// A flow brings no gutter of its own: put it in Page, or in AppShell's main region.
export function SettingsScreen() {
  const [digest, setDigest] = useState(true);
  return (
    <Page render={<main />} width="narrow">
      <SettingsFlow
        title="Settings"
        groups={[
          {
            id: 'notifications',
            title: 'Notifications',
            rows: [
              { id: 'digest', title: 'Daily digest', toggle: { checked: digest, onCheckedChange: setDigest } },
              { id: 'profile', title: 'Profile', value: 'Ada Lovelace', href: '/settings/profile' },
            ],
          },
        ]}
      />
    </Page>
  );
}
```

#### HTML

With scripts, `window.Lede.SettingsFlow` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<main class="ld-page ld-stack-lg ld-page-narrow ld-page-inset">
  <div class="ld-flow ld-flow-narrow">
    <header class="ld-page-header">
      <div class="ld-page-header-row">
        <div class="ld-page-header-text">
          <h1 tabindex="-1" class="text-large-title ld-page-title">Settings</h1>
        </div>
      </div>
    </header>
    <div class="ld-flow-stack">
      <section class="ld-list" aria-labelledby="_settings-R_6_">
        <header class="ld-list-header">
          <h2 id="_settings-R_6_" class="ld-list-title">Notifications</h2>
        </header>
        <ul class="ld-list-body">
          <li class="ld-row-wrap">
            <div class="ld-row"><span class="ld-row-primary"><span class="ld-row-main"><span class="ld-row-title">Daily digest</span></span></span><span class="ld-row-trailing"><span class="ld-switch"><span data-checked="" role="switch" tabindex="0" id="base-ui-_settings-R_qre_" aria-checked="true" aria-label="Daily digest" class="ld-switch-track"><span data-checked="" class="ld-switch-knob"></span></span><input id="base-ui-_settings-R_qreH1_" style="clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0;padding:0;width:1px;height:1px;margin:0;position:fixed;top:0;left:0" tabindex="-1" type="checkbox" aria-hidden="true" checked=""/></span></span></div>
          </li>
          <li class="ld-row-wrap">
            <div class="ld-row"><a class="ld-row-primary ld-row-target" href="/settings/profile"><span class="ld-row-main"><span class="ld-row-title">Profile</span></span><span class="ld-row-value">Ada Lovelace</span></a><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
          </li>
        </ul>
      </section>
    </div>
  </div>
</main>
```

## Blocks

### AccentPicker

Native radio inputs for ThemeProvider's accent presets, each with a swatch and a visible name.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `Preset` |  | The checked preset. Leave it unset when no preset is the one showing, such as a look's own accent: none is checked. |
| `onValueChange` (required) | `(value: Preset) => void` |  |  |
| `name` | `string` |  | Radio group name. Defaults to a generated id. |
| `label` | `string` |  | Names the group for screen readers, as SegmentedControl's `label` does: the picker is then its own `<fieldset>`. Put it in a FormSection with `group={false}` and the same `legend`, so the name shows and is read once. Leave it unset only inside a FormSection that is a group itself, whose `<legend>` then names it. |
| `aria-describedby` | `string` |  | A description read with the group, such as a FormSection's (see its `descriptionId`). It needs `label`. |
| `labels` | `Partial<AccentPickerLabels>` |  | Names to use in place of the English defaults in `accentPickerLabels`. |
| `className` | `string` |  |  |

#### Accessibility

- Native radio inputs, one per accent preset, each with a visible name, so color is never the only cue. `label` names the group, as it does every control that is a group.
- Renders a `<div>`.
- Radio group: Tab reaches the checked option; the arrow keys move and check, and the `<legend>` names the group.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { useState } from 'react';
import { AccentPicker } from '@/components/lede/blocks/accent-picker';
import { FormSection } from '@/components/lede/blocks/form-section';
import { ThemeProvider, type Preset } from '@/components/lede/theme-provider';

export function AccentSetting() {
  const [accent, setAccent] = useState<Preset>('blue');
  return (
    <ThemeProvider accent={accent}>
      <FormSection legend="Accent" group={false}>
        <AccentPicker label="Accent" value={accent} onValueChange={setAccent} />
      </FormSection>
    </ThemeProvider>
  );
}
```

#### HTML

With scripts, `window.Lede.AccentPicker` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div class="ld-theme" data-theme="light" data-glass="regular" style="--primary:var(--preset-blue)" data-surface="none">
  <div class="ld-form-section">
    <p class="ld-form-legend" aria-hidden="true">Accent</p>
    <div class="ld-form-body">
      <fieldset class="ld-accents">
        <legend class="ld-sr-only">Accent</legend><label class="ld-accent"><input type="radio" class="ld-accent-input" name="_accent-picker-R_7_" checked="" value="blue"/><span class="ld-accent-swatch" style="background:var(--preset-blue)" aria-hidden="true"></span><span class="ld-accent-name">Blue</span></label><label class="ld-accent"><input type="radio" class="ld-accent-input" name="_accent-picker-R_7_" value="indigo"/><span class="ld-accent-swatch" style="background:var(--preset-indigo)" aria-hidden="true"></span><span class="ld-accent-name">Indigo</span></label><label class="ld-accent"><input type="radio" class="ld-accent-input" name="_accent-picker-R_7_" value="teal"/><span class="ld-accent-swatch" style="background:var(--preset-teal)" aria-hidden="true"></span><span class="ld-accent-name">Teal</span></label><label class="ld-accent"><input type="radio" class="ld-accent-input" name="_accent-picker-R_7_" value="green"/><span class="ld-accent-swatch" style="background:var(--preset-green)" aria-hidden="true"></span><span class="ld-accent-name">Green</span></label><label class="ld-accent"><input type="radio" class="ld-accent-input" name="_accent-picker-R_7_" value="orange"/><span class="ld-accent-swatch" style="background:var(--preset-orange)" aria-hidden="true"></span><span class="ld-accent-name">Orange</span></label><label class="ld-accent"><input type="radio" class="ld-accent-input" name="_accent-picker-R_7_" value="pink"/><span class="ld-accent-swatch" style="background:var(--preset-pink)" aria-hidden="true"></span><span class="ld-accent-name">Pink</span></label><label class="ld-accent"><input type="radio" class="ld-accent-input" name="_accent-picker-R_7_" value="graphite"/><span class="ld-accent-swatch" style="background:var(--preset-graphite)" aria-hidden="true"></span><span class="ld-accent-name">Graphite</span></label>
      </fieldset>
    </div>
  </div>
</div>
```

### AppShell

A page layout: a skip link, one primary `<nav>` and a `<main>`, where the nav is a sidebar on wide screens and a floating GlassBar on narrow ones. It fits an app with three to five places, each a whole screen.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `brand` (required) | `React.ReactNode` |  | Product name or wordmark, shown at the top of the sidebar. |
| `nav` (required) | `ShellNavItem[]` |  | Three to five places. Sidebar on wide screens, a floating GlassBar on narrow ones. |
| `current` (required) | `string` |  | The current place, marked with `aria-current="page"`. Its label also names `<main>`. |
| `navLabel` | `string` | `Primary` | Accessible name of the primary navigation. Default `'Primary'`. |
| `sidebarFooter` | `React.ReactNode` |  | Extra sidebar content under the nav, on wide screens only, such as a footer link. |
| `mainId` | `string` | `main` | The `<main>`'s id, which the skip link targets. Default `'main'`; give each shell its own when a page has two. |
| `labels` | `Partial<AppShellLabels>` |  | Words to use in place of the English defaults in `appShellLabels`. |
| `children` (required) | `React.ReactNode` |  |  |
| `className` | `string` |  |  |

#### Accessibility

- Page layout: a skip link, a `<nav>` and a `<main>`, `id="main"` unless `mainId` says otherwise. Wide screens get a sidebar, and narrow screens get the same places in a bottom GlassBar. CSS shows only one of the two navs at a time, so assistive tech meets exactly one "Primary" landmark.
- Renders a `<div>`, with `<h1>`.
- ARIA it sets: `aria-label`, `aria-current`.
- `<a href>`: Tab reaches it; Enter follows it.
- `<nav>`: a landmark, named by its `aria-label`.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { AppShell } from '@/components/lede/blocks/app-shell';
import { PageHeader } from '@/components/lede/blocks/page-header';

const NAV = [
  { value: 'today', label: 'Today', href: '/' },
  { value: 'inbox', label: 'Inbox', href: '/inbox' },
  { value: 'settings', label: 'Settings', href: '/settings' },
];

// A sidebar on wide screens and a floating GlassBar on narrow ones; the page goes inside <main>.
export function Layout({ current }: { current: string }) {
  return (
    <AppShell brand="Daybook" nav={NAV} current={current}>
      <PageHeader title="Today" summary="2 decisions need you" focusOnMount={false} />
    </AppShell>
  );
}
```

#### HTML

With scripts, `window.Lede.AppShell` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div class="ld-shell"><a class="ld-skip" href="#main">Skip to content</a>
  <nav class="ld-shell-sidebar" aria-label="Primary">
    <div class="ld-shell-brand">Daybook</div>
    <ul class="ld-shell-nav">
      <li><a class="ld-shell-link" href="/" aria-current="page"><span>Today</span></a></li>
      <li><a class="ld-shell-link" href="/inbox"><span>Inbox</span></a></li>
      <li><a class="ld-shell-link" href="/settings"><span>Settings</span></a></li>
    </ul>
  </nav>
  <main id="main" class="ld-shell-main" tabindex="-1" aria-label="Today">
    <header class="ld-page-header">
      <div class="ld-page-header-row">
        <div class="ld-page-header-text">
          <h1 tabindex="-1" class="text-large-title ld-page-title">Today</h1>
          <p class="ld-page-summary">2 decisions need you</p>
        </div>
      </div>
    </header>
  </main>
  <div class="ld-shell-tabbar">
    <nav aria-label="Primary" class="ld-bar ld-glass">
      <ul class="ld-bar-list">
        <li><a class="ld-bar-item" href="/" aria-current="page"><span>Today</span></a></li>
        <li><a class="ld-bar-item" href="/inbox"><span>Inbox</span></a></li>
        <li><a class="ld-bar-item" href="/settings"><span>Settings</span></a></li>
      </ul>
    </nav>
  </div>
</div>
```

### EmptyState

A quiet `<section>` for a place with nothing in it: a heading, one sentence and at most one action.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `React.ReactNode` |  |  |
| `description` | `React.ReactNode` |  | What this place is for, and what fills it. |
| `action` | `React.ReactNode` |  | At most one action. |
| `headingLevel` | `2 \| 3 \| 4` | `2` | Heading level. Default 2. |
| `className` | `string` |  |  |

#### Accessibility

- A quiet, centered `<section>`: a heading, one sentence and at most one action.
- Renders a `<section>`, with `<h2>`.
- `<button>`: Tab reaches it; Enter and Space press it.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { EmptyState } from '@/components/lede/blocks/empty-state';
import { Button } from '@/components/lede/button';

export function EmptyInbox({ onCompose }: { onCompose: () => void }) {
  return (
    <EmptyState
      title="No messages"
      description="New messages land here."
      action={<Button variant="tinted" onClick={onCompose}>Write a message</Button>}
    />
  );
}
```

#### HTML

With scripts, `window.Lede.EmptyState` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<section class="ld-empty">
  <h2 class="text-title-3 ld-empty-title">No messages</h2>
  <p class="ld-empty-text">New messages land here.</p>
  <div class="ld-empty-action"><button type="button" class="ld-btn ld-btn-tinted">Write a message</button></div>
</section>
```

### FormSection

A native `<fieldset>` and `<legend>` on a card surface, grouping and naming related fields.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `legend` (required) | `React.ReactNode` |  | Names the group of fields; announced with each field inside. |
| `description` | `React.ReactNode` |  | One sentence on why these fields are asked for. |
| `descriptionId` | `string` |  | The description's id, for a control that reads it with `group={false}`. Default: a generated id. |
| `children` (required) | `React.ReactNode` |  |  |
| `group` | `boolean` | `true` | `false` when the section holds one control that is already a named group, such as a SegmentedControl, given the same name as `legend`. The section is then a `<div>`, and the legend shows but is left to that control to announce, so the name isn't read twice. A `description` is then read as plain text, not with the control: give the section a `descriptionId` and pass it to the control as `aria-describedby`. Default `true`. |
| `className` | `string` |  |  |

#### Accessibility

- A native `<fieldset>` and `<legend>` on a card surface: related fields, grouped and named. Lede names a group once. Fields are named by the section's `legend`. A control that is a group itself, such as SegmentedControl or AccentPicker, is named by its own `label`; a section holding only that control takes `group={false}` and the same `legend`, which then shows without being read again.
- Renders a `<form>`.
- ARIA it sets: `aria-describedby`.
- Text field: its `<label>` names it, and the hint or error is its description.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { FormSection } from '@/components/lede/blocks/form-section';
import { TextField } from '@/components/lede/text-field';

export function ProfileForm({ onSubmit }: { onSubmit: (data: FormData) => void }) {
  return (
    <form action={onSubmit}>
      <FormSection legend="About you" description="We use this on your profile.">
        <TextField label="Name" name="name" autoComplete="name" />
      </FormSection>
    </form>
  );
}
```

#### HTML

With scripts, `window.Lede.FormSection` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<form>
  <fieldset class="ld-form-section" aria-describedby="_form-section-R_0_">
    <legend class="ld-form-legend">About you</legend>
    <p id="_form-section-R_0_" class="ld-form-description">We use this on your profile.</p>
    <div class="ld-form-body">
      <div class="ld-field"><label id="base-ui-_form-section-R_v_" for="base-ui-_form-section-R_7_" class="ld-field-label">Name</label><input id="base-ui-_form-section-R_7_" autoComplete="name" class="ld-field-input" name="name"/></div>
    </div>
  </fieldset>
</form>
```

### MasterDetail

A list and its detail as two named regions, side by side on wide screens. On narrow screens the route picks one to show, and `useStackedPanes` says which layout is on.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `listLabel` (required) | `string` |  | Accessible name of the list region, such as "Messages". |
| `detailLabel` (required) | `string` |  | Accessible name of the detail region, such as "Message". |
| `list` (required) | `React.ReactNode` |  | The list pane: usually a PageHeader and a ListGroup. |
| `detail` (required) | `React.ReactNode` |  | The selected item. `null`, `undefined`, `false`, `true`, `''` and `0` mean nothing is selected, so `selected && <Message />` works. |
| `empty` | `React.ReactNode` |  | Shown in the detail pane on wide screens when nothing is selected. |
| `stickyList` | `boolean` | `false` | On wide screens, the list pane stays in view and scrolls on its own while the page scrolls the detail, for a long list beside a long detail. Default `false`, which keeps the detail in view and scrolls the list with the page; a detail taller than the window scrolls on its own, so its end can be reached. |
| `className` | `string` |  |  |

#### Accessibility

- Two named regions side by side on wide screens. On narrow screens only one shows at a time: the list, or the detail when one is selected, chosen by the route so Back works. The hidden pane is `display: none`, so it leaves the tab order and the accessibility tree. When the pane that holds focus hides, focus follows to the one that shows: the detail's first heading when it opens, and back to the control that opened it when it closes, else the list's first heading. A detail that moves focus itself, as InboxFlow's does, keeps its choice.
- Renders a `<div>`, with `<h2>`.
- Roles: `status`.
- ARIA it sets: `aria-label`, `aria-labelledby`, `aria-current`, `aria-live`.
- `<a href>`: Tab reaches it; Enter follows it.
- Checkbox: Space toggles it; `indeterminate` is read as mixed.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { useState } from 'react';
import { MasterDetail } from '@/components/lede/blocks/master-detail';
import { SelectionBar } from '@/components/lede/blocks/selection-bar';
import { ListGroup, ListRow } from '@/components/lede/list';
import { Checkbox } from '@/components/lede/checkbox';

interface Message { id: string; subject: string; body: string }

// The selection lives in the route, so Back returns from the detail to the list.
export function Inbox({ messages, openId, onArchive }: { messages: Message[]; openId: string | null; onArchive: (ids: string[]) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const open = messages.find((m) => m.id === openId);
  const toggle = (id: string, on: boolean) => setPicked((p) => (on ? [...p, id] : p.filter((x) => x !== id)));
  return (
    <>
      <MasterDetail
        listLabel="Messages"
        detailLabel="Message"
        list={
          <ListGroup title="Inbox">
            {messages.map((m) => (
              <ListRow
                key={m.id}
                title={m.subject}
                href={`/inbox/${m.id}`}
                current={m.id === openId}
                control={<Checkbox aria-label={`Select ${m.subject}`} checked={picked.includes(m.id)} onChange={(e) => toggle(m.id, e.currentTarget.checked)} />}
              />
            ))}
          </ListGroup>
        }
        detail={open ? <article><h2>{open.subject}</h2><p>{open.body}</p></article> : null}
        empty={<p>Pick a message to read it.</p>}
      />
      <SelectionBar
        count={picked.length}
        noun={{ one: 'message', other: 'messages' }}
        actions={[{ label: 'Archive', onSelect: () => { onArchive(picked); setPicked([]); } }]}
        onClear={() => setPicked([])}
      />
    </>
  );
}
```

#### HTML

With scripts, `window.Lede.MasterDetail` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div class="ld-md" data-detail-open="true">
  <section class="ld-md-list" aria-label="Messages">
    <section class="ld-list" aria-labelledby="_master-detail-R_5_">
      <header class="ld-list-header">
        <h2 id="_master-detail-R_5_" class="ld-list-title">Inbox</h2>
      </header>
      <ul class="ld-list-body">
        <li class="ld-row-wrap ld-row-lead">
          <div class="ld-row"><span class="ld-row-control"><span class="ld-checkbox"><input type="checkbox" class="ld-checkbox-input" aria-label="Select Venue contract"/><span class="ld-checkbox-box" aria-hidden="true"></span></span></span><a class="ld-row-primary ld-row-target" href="/inbox/m1" aria-current="page"><span class="ld-row-main"><span class="ld-row-title">Venue contract</span></span></a><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
        </li>
        <li class="ld-row-wrap ld-row-lead">
          <div class="ld-row"><span class="ld-row-control"><span class="ld-checkbox"><input type="checkbox" class="ld-checkbox-input" aria-label="Select Q3 budget"/><span class="ld-checkbox-box" aria-hidden="true"></span></span></span><a class="ld-row-primary ld-row-target" href="/inbox/m2"><span class="ld-row-main"><span class="ld-row-title">Q3 budget</span></span></a><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
        </li>
      </ul>
    </section>
  </section>
  <section class="ld-md-detail" aria-label="Message">
    <article>
      <h2>Venue contract</h2>
      <p>The venue sent the contract for the March offsite.</p>
    </article>
  </section>
</div>
<p class="ld-sr-only" role="status" aria-live="polite"></p>
```

### PageHeader

A screen's `<h1>` and its one-line summary, with an optional back link and actions. The heading takes focus on mount unless `focusOnMount` is false.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `React.ReactNode` |  | The screen's title: its one `<h1>`. |
| `summary` | `React.ReactNode` |  | The page's takeaway in one line: what needs attention, or the state. Lead with the number. |
| `leading` | `React.ReactNode` |  | A picture beside the title, such as an Avatar or an app's mark. The title already names it, so it's hidden from assistive tech, unless `leadingLink` makes it a link. |
| `leadingLink` | `{ href: string; label: string }` |  | Makes `leading` a link, such as an app's mark that goes home: `{ href: '/', label: 'Home' }`. The label names the link, since the picture has no text of its own. |
| `back` | `{ href: string; label: string } \| { label: string; onSelect: () => void }` |  | Back for nested screens: a link, such as `{ href: '/settings', label: 'Settings' }`, or a button that acts in place, such as `{ label: 'Inbox', onSelect: close }` for a detail that opened inside the page. A button moves no focus itself, so `onSelect` decides where focus returns, such as to the control that opened the detail. |
| `backOnEscape` | `boolean` | `true` | Escape activates the back link, unless a layer above it took the key first: an open menu or dialog, or the focused field when its text changed since it took focus. It doesn't see a form's other fields, so a form that must keep Escape while it has unsaved changes turns this off while dirty, as ProfileFlow does. Default `true` when `back` is set on a level 1 heading. A level 2 or 3 header sits inside another screen, so its Escape is off unless you turn it on. |
| `actions` | `React.ReactNode` |  | One or two Buttons, at most one of them filled. |
| `headingLevel` | `1 \| 2 \| 3` | `1` | Heading level: 1 for a screen's title, 2 for a header shown inside another page, or 3 for one under a heading of that page, such as a chat message's author. Level 3 draws a smaller title. Default 1. |
| `focusOnMount` | `boolean` | `true` | Focus the heading on mount, and again each time this turns `true`, so people using a keyboard or a screen reader land on the new screen. A screen that shows its list again after a detail, such as InboxFlow, sets it back to `true` to land there. It yields when something else in the same commit moved focus inside its `<main>`. Default `true`. |
| `headingRef` | `React.Ref<HTMLHeadingElement>` |  | The heading element, for moving focus here after an action removes the focused control. |
| `className` | `string` |  |  |

#### Accessibility

- A `<header>` with the screen's `<h1>` and its one-line summary: the top level of progressive disclosure.
- Renders a `<header>`, with `<h1>`.
- `<button>`: Tab reaches it; Enter and Space press it.
- `<a href>`: Tab reaches it; Enter follows it.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { PageHeader } from '@/components/lede/blocks/page-header';
import { Button } from '@/components/lede/button';

// The screen's one h1. It takes focus when the screen mounts.
export function InboxHeader({ unread, total }: { unread: number; total: number }) {
  return (
    <PageHeader
      title="Inbox"
      summary={`${unread} unread of ${total}`}
      back={{ href: '/', label: 'Today' }}
      actions={<Button size="sm">Select</Button>}
    />
  );
}
```

#### HTML

With scripts, `window.Lede.PageHeader` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<header class="ld-page-header"><a class="ld-back" href="/"><svg viewBox="0 0 8 14" width="8" height="14" fill="none" aria-hidden="true"><path d="M6.5 1.5 1.5 7l5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>Today</a>
  <div class="ld-page-header-row">
    <div class="ld-page-header-text">
      <h1 tabindex="-1" class="text-large-title ld-page-title">Inbox</h1>
      <p class="ld-page-summary">3 unread of 12</p>
    </div>
    <div class="ld-page-actions"><button type="button" class="ld-btn ld-btn-gray ld-btn-sm">Select</button></div>
  </div>
</header>
```

### StepIndicator

An `<ol>` of steps that marks the current one with `aria-current="step"`. Narrow screens show only its summary, such as "Step 2 of 3 · Preferences".

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` (required) | `string[]` |  | Step names, in order. |
| `current` (required) | `number` |  | Zero-based index of the current step. |
| `labels` | `Partial<StepIndicatorLabels>` |  | Words to use in place of the English defaults in `stepIndicatorLabels`. |
| `className` | `string` |  |  |

#### Accessibility

- A group named "Progress" holding an ordered list with `aria-current="step"`. Summary first: narrow screens show and read only "Step 2 of 3 · Preferences", and the full list replaces it when there is room.
- Renders a `<div>`.
- Roles: `group`.
- ARIA it sets: `aria-label`, `aria-current`.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { StepIndicator } from '@/components/lede/blocks/step-indicator';

export function SetupProgress({ step }: { step: number }) {
  return <StepIndicator steps={['Account', 'Preferences', 'Review']} current={step} />;
}
```

#### HTML

With scripts, `window.Lede.StepIndicator` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div role="group" class="ld-steps" aria-label="Progress">
  <p class="ld-steps-summary">Step 3 of 3 · Review</p>
  <ol class="ld-steps-list">
    <li class="ld-step" data-state="done"><span class="ld-step-mark" aria-hidden="true">✓</span><span>Account</span><span class="ld-sr-only"> (completed)</span></li>
    <li class="ld-step" data-state="done"><span class="ld-step-mark" aria-hidden="true">✓</span><span>Preferences</span><span class="ld-sr-only"> (completed)</span></li>
    <li class="ld-step" data-state="current" aria-current="step"><span class="ld-step-mark" aria-hidden="true">3</span><span>Review</span></li>
  </ol>
</div>
```

### SummaryCard

An `<article>` whose heading is a link that covers the card, with a figure, a one-line takeaway and a status in words.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `string` |  | What this card is about, such as "Decisions". It is the link text and the card's heading. |
| `summary` (required) | `React.ReactNode` |  | The takeaway sentence, such as "2 need you by Thursday". |
| `figure` | `React.ReactNode` |  | One glanceable figure, such as "2" or "$420". |
| `status` | `{ tone: StatusTone; label: string }` |  | A status word, always spelled out. The tone adds color to it. |
| `href` | `string` |  | Where the next level lives. The whole card is the link's target. |
| `headingLevel` | `2 \| 3 \| 4` | `3` | Heading level. Default 3. |
| `className` | `string` |  |  |

#### Accessibility

- An `<article>` whose heading is a real link stretched over the card. Figure, summary and status read in order.
- Renders a `<article>`, with `<h3>`.
- `<a href>`: Tab reaches it; Enter follows it.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { SummaryCard } from '@/components/lede/blocks/summary-card';

export function DecisionsCard({ due }: { due: number }) {
  return (
    <SummaryCard
      title="Decisions"
      figure={due}
      summary="Both due by Thursday."
      status={{ tone: 'caution', label: 'Needs you' }}
      href="/decisions"
    />
  );
}
```

#### HTML

With scripts, `window.Lede.SummaryCard` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<article class="ld-summary-card ld-summary-card-link">
  <h3 class="ld-summary-title"><a href="/decisions" class="ld-summary-target">Decisions</a></h3>
  <p class="ld-summary-figure">3</p>
  <p class="ld-summary-text">Both due by Thursday.</p>
  <p class="ld-status ld-status-caution"><span class="ld-status-dot" aria-hidden="true"></span>Needs you</p><svg class="ld-summary-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>
</article>
```

### Page

Page is a page's box for an app without AppShell: a gutter, a widest width and even space between its sections. Stack puts its children one under another with one gap between each.

#### Page props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `width` | `'flow' \| 'narrow' \| 'full'` | `flow` | How wide the page gets: `'flow'` is `layout-flow-max-width`, `'narrow'` is `layout-flow-narrow-max-width`, for a form, and `'full'` fills its box. Default `'flow'`. |
| `inset` | `boolean` | `true` | The gutter around the page: `--space-4`, and `--space-8` from the sidebar's breakpoint, as AppShell's main area has. Turn it off inside AppShell, which has its own. Default `true`. |
| `gap` | `StackProps['gap']` | `lg` | Space between the page’s children, as Stack’s `gap`. Default `'lg'`. |

#### Stack props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `gap` | `'sm' \| 'md' \| 'lg'` | `lg` | Space between the children: `'sm'` is `--space-2`, for parts of one thing, `'md'` is `--space-4`, for related things, and `'lg'` is `--space-6`, for a page’s sections, as Lede’s flows space theirs. Default `'lg'`. |

#### Accessibility

- A page’s box for an app without AppShell: a gutter, a widest width and the space between its sections, a PageHeader first. A `<div>` by default; pass `render={<main />}` when it’s the page’s main content.
- Children one under another, with the same space between each. A `<div>` by default; pass `render={<section />}` for a titled region. A PageHeader in it drops its own bottom margin, so the gap alone spaces it.
- Renders a `<main>`, with `<h1>` and `<h2>`.
- ARIA it sets: `aria-labelledby`.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { Page, Stack } from '@/components/lede/blocks/page';
import { PageHeader } from '@/components/lede/blocks/page-header';
import { ListGroup, ListRow } from '@/components/lede/list';

export function HostsPage() {
  return (
    <Page render={<main />}>
      <PageHeader title="Hosts" summary="1 needs a look" />
      <Stack gap="sm">
        <p>Checked 2 minutes ago.</p>
        <ListGroup title="Sorted by name">
          <ListRow title="api-iad-1" value="Up to date" />
          <ListRow title="edge-sfo-2" value="Failed" />
        </ListGroup>
      </Stack>
    </Page>
  );
}
```

#### HTML

With scripts, `window.Lede.Page` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<main class="ld-page ld-stack-lg ld-page-flow ld-page-inset">
  <header class="ld-page-header">
    <div class="ld-page-header-row">
      <div class="ld-page-header-text">
        <h1 tabindex="-1" class="text-large-title ld-page-title">Hosts</h1>
        <p class="ld-page-summary">1 needs a look</p>
      </div>
    </div>
  </header>
  <div class="ld-stack ld-stack-sm">
    <p>Checked 2 minutes ago.</p>
    <section class="ld-list" aria-labelledby="_page-R_a_">
      <header class="ld-list-header">
        <h2 id="_page-R_a_" class="ld-list-title">Sorted by name</h2>
      </header>
      <ul class="ld-list-body">
        <li class="ld-row-wrap">
          <div class="ld-row"><span class="ld-row-primary"><span class="ld-row-main"><span class="ld-row-title">api-iad-1</span></span><span class="ld-row-value">Up to date</span></span></div>
        </li>
        <li class="ld-row-wrap">
          <div class="ld-row"><span class="ld-row-primary"><span class="ld-row-main"><span class="ld-row-title">edge-sfo-2</span></span><span class="ld-row-value">Failed</span></span></div>
        </li>
      </ul>
    </section>
  </div>
</main>
```

### AgentChanges

What an agent did or proposes, as one line that opens to the list of changes, with its state in words and actions such as Undo or Apply. AgentMark marks a row or field an agent changed.

#### AgentChanges props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `React.ReactNode` |  | The takeaway, count and verb first, then who: “14 archived by the assistant”, “3 changes from the assistant”. It names the block. |
| `state` (required) | `AgentChangesState` |  | Where the changes stand. It sets the edge, the state word and the spark's color. |
| `summary` | `React.ReactNode` |  | One line after the state word, such as what the agent was asked or why it stopped. |
| `changes` (required) | `AgentChange[]` |  | What changed, or would. The list stays closed until the person opens it, and find-in-page can open it. |
| `actions` | `AgentChangesAction[]` |  | Keep it to three, most likely first. In `'applied'`, Undo for as long as the change can be undone. `onSelect` may change `state` later, as after a round trip: focus moves to the title once the button goes. |
| `defaultOpen` | `boolean` | `false` | Whether the list is open at first. Default `false`. |
| `headingLevel` | `2 \| 3 \| 4 \| 5 \| 6` | `3` | Level of the title's heading. Default 3. |
| `labels` | `Partial<AgentChangesLabels>` |  | Words to use in place of the English defaults in `agentChangesLabels`. |
| `className` | `string` |  | Classes for the `<section>`. |

#### AgentMark props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `by` | `string` |  | Who changed it, as the product names the agent. Default “the assistant”. |
| `was` | `React.ReactNode` |  | The value before the change, so the person can judge it without opening anything. |
| `labels` | `Partial<AgentMarkLabels>` |  | Words to use in place of the English defaults in `agentMarkLabels`. |
| `className` | `string` |  |  |

#### Accessibility

- A summary of what an agent did or proposes, one line that opens to the list: a `<section>` named by its title, with the state in words, a Show changes button and up to three actions. Changes not yet made draw a dashed edge, and made ones a solid one. When an action takes away the button that had focus, focus moves to the title, which then reads the new state; a screen that removes the whole block moves focus itself.
- A quiet mark on a row or field an agent changed: the spark, “Changed by the assistant” and, with `was`, the old value. A `<span>` that takes the size of the text around it and wraps with it, so it fits a ListRow's `subtitle` or a field's description.
- Renders a `<section>`, with `<h3>`.
- Roles: `status`.
- ARIA it sets: `aria-labelledby`, `aria-live`, `aria-describedby`, `aria-expanded`.
- `<button>`: Tab reaches it; Enter and Space press it.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import * as React from 'react';
import { AgentChanges, type AgentChange } from '@/components/lede/blocks/agent-changes';

const ARCHIVED: AgentChange[] = [
  { id: 'n1', title: 'This week in design systems', detail: 'Component Weekly · Nov 28' },
  { id: 'n2', title: 'Your November statement is ready', detail: 'Northwind Bank · Nov 27' },
  { id: 'n3', title: '5 talks we liked this month', detail: 'Frontend Digest · Nov 25' },
];

export function ArchivedByAssistant() {
  const [undone, setUndone] = React.useState(false);
  return (
    <AgentChanges
      title={undone ? '3 messages back in the Inbox' : '3 archived by the assistant'}
      state={undone ? 'undone' : 'applied'}
      summary="Newsletters older than a week"
      changes={ARCHIVED}
      actions={undone ? [] : [{ label: 'Undo', onSelect: () => setUndone(true) }]}
    />
  );
}
```

#### HTML

With scripts, `window.Lede.AgentChanges` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<section aria-labelledby="_agent-changes-R_0_" data-closed="" class="ld-agent ld-agent-made ld-agent-applied">
  <p class="ld-sr-only" role="status" aria-live="polite"></p>
  <div class="ld-agent-head"><span class="ld-agent-badge"><svg class="ld-agent-glyph" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1q.9 6.1 7 7-6.1.9-7 7-.9-6.1-7-7 6.1-.9 7-7Z" fill="currentColor"></path></svg></span>
    <div class="ld-agent-text">
      <h3 id="_agent-changes-R_0_" aria-describedby="_agent-changes-R_0H1_" tabindex="-1" class="ld-agent-title">3 archived by the assistant</h3>
      <p id="_agent-changes-R_0H1_" class="ld-agent-summary"><span class="ld-status ld-status-positive"><span class="ld-status-dot" aria-hidden="true"></span>Done</span> · Newsletters older than a week</p>
    </div>
    <div class="ld-agent-actions"><button type="button" tabindex="0" aria-expanded="false" class="ld-btn ld-btn-plain ld-btn-sm">Show changes</button><button type="button" class="ld-btn ld-btn-gray ld-btn-sm">Undo</button></div>
  </div>
  <div data-closed="" data-starting-style="" hidden="" id="base-ui-_agent-changes-R_1_" style="--collapsible-panel-height:auto;--collapsible-panel-width:auto" class="ld-agent-panel">
    <ul class="ld-agent-list">
      <li class="ld-agent-change"><span class="ld-agent-change-title">This week in design systems</span><span class="ld-agent-change-detail">Component Weekly · Nov 28</span></li>
      <li class="ld-agent-change"><span class="ld-agent-change-title">Your November statement is ready</span><span class="ld-agent-change-detail">Northwind Bank · Nov 27</span></li>
      <li class="ld-agent-change"><span class="ld-agent-change-title">5 talks we liked this month</span><span class="ld-agent-change-detail">Frontend Digest · Nov 25</span></li>
    </ul>
  </div>
</section>
```

### Chat

A conversation with an assistant and the composer under it, for the AI SDK's `useChat()` or any source of the same message shapes. Replies show Markdown, reasoning, tool calls with Allow and Deny, files and sources as they stream.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `messages` (required) | `ChatMessageData[]` |  | The conversation, oldest first: `useChat()`'s `messages`. |
| `status` (required) | `ChatStatus` |  | `useChat()`'s `status`. While it's `'submitted'` or `'streaming'` the composer's Send is Stop. |
| `error` | `Error` |  | What went wrong, when `status` is `'error'`: `useChat()`'s `error`. Its message shows beside Try again. |
| `onSend` | `(message: ChatSend) => unknown` |  | Sends the composer's message. Pass `useChat()`'s `sendMessage`. With no `onSend` there's no composer. A message sent while a reply streams waits for it to end, says so above the composer, and Escape cancels it. |
| `onStop` | `() => unknown` |  | Stops the reply. Pass `useChat()`'s `stop`. |
| `onRetry` | `(options: { messageId?: string }) => unknown` |  | Asks for a reply again, the last one or `messageId`. Pass `useChat()`'s `regenerate`. It adds Retry and Try again. |
| `onApproval` | `(response: { id: string; approved: boolean }) => unknown` |  | Answers a tool call that waits for the person. Pass `useChat()`'s `addToolApprovalResponse`. |
| `assistant` | `string` |  | Who answers, by name, as each reply's heading and in what's announced. Default “Assistant”. |
| `assistantAvatar` | `string` |  | The assistant's picture. Its initial shows when there's none. |
| `time` | `(message: ChatMessageData) => Date \| undefined` |  | When a message was sent or began, for the time after its heading. |
| `empty` | `React.ReactNode` |  | Shown while the conversation is empty: a heading and a sentence, or anything else. |
| `suggestions` | `string[]` |  | Prompts to offer while the conversation is empty. A press sends one. |
| `keepSuggestions` | `boolean` | `false` | Whether the suggestions stay under the conversation after it starts, while no reply streams. Default `false`. |
| `renderPart` | `(part: ChatPart, message: ChatMessageData, state: { live: boolean }) => React.ReactNode \| undefined` |  | Draws a part Chat doesn't, such as a `data-*` part, or draws any part, a tool call's included, in place of Chat. Return `undefined` to leave it to Chat and `null` to draw nothing. `live` is whether the message still streams. |
| `renderAfter` | `(message: ChatMessageData, state: { live: boolean }) => React.ReactNode` |  | Draws more under a message's parts, such as notes on what the person did in it, or how a reply was made. |
| `failure` | `(message: ChatMessageData) => string \| undefined` |  | Why a reply that streamed to its end failed all the same, such as one with nothing to show; `undefined` when it didn't. Chat marks it as failed, says why and offers Try again, as it does for an error. |
| `ask` | `{ text: string; key: number \| string }` |  | A question to send from elsewhere, such as a link. It goes once for each new `key`: at once, or after the reply that streams, as a message sent then would. |
| `autoFocus` | `boolean` | `false` | Whether focus starts in the composer, for a page that is the chat. Default `false`. |
| `attachments` | `boolean \| string` | `false` | Whether the composer takes files, and which: `true`, or an `accept` list such as `'image/*,.pdf'`. Default `false`. |
| `draft` | `string` |  | The composer's text, to fill it from elsewhere. Pair it with `onDraftChange`. |
| `onDraftChange` | `(draft: string) => void` |  |  |
| `headingLevel` | `2 \| 3 \| 4 \| 5` | `2` | Level of each message's heading, its author. Default 2, under a page's h1. |
| `labels` | `Partial<ChatLabels>` |  | Words to use in place of the English defaults in `chatLabels`. |
| `className` | `string` |  | Classes for the outer `<div>`. |

#### Accessibility

- A conversation with an assistant and the composer under it, for `useChat()` or any source of the same message shapes. Replies show Markdown, reasoning, tool calls with Allow and Deny, files and sources as they stream. The conversation scrolls in its own region and fills the height its parent gives it.
- Renders a `<div>`, with `<h2>`.
- Roles: `status`.
- ARIA it sets: `aria-label`, `aria-labelledby`, `aria-expanded`, `aria-describedby`.
- `<button>`: Tab reaches it; Enter and Space press it.
- Text field: its `<label>` names it, and the hint or error is its description.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import * as React from 'react';
import { Chat, type ChatMessageData } from '@/components/lede/blocks/chat';

const MESSAGES: ChatMessageData[] = [
  { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'What’s left on my calendar this week?' }] },
  {
    id: 'a1',
    role: 'assistant',
    parts: [
      { type: 'tool-getCalendar', toolCallId: 'c1', state: 'output-available', input: { range: 'This week' }, output: { events: 4 } },
      { type: 'text', text: 'You have **4 meetings** left, and Thursday afternoon is the busiest stretch.' },
    ],
  },
];

export function CalendarChat() {
  const [messages, setMessages] = React.useState(MESSAGES);
  return (
    <div style={{ height: 420 }}>
      <Chat
        assistant="Daybook"
        messages={messages}
        status="ready"
        onSend={({ text }) => setMessages((m) => [...m, { id: `u${m.length}`, role: 'user', parts: [{ type: 'text', text }] }])}
      />
    </div>
  );
}
```

#### HTML

With scripts, `window.Lede.Chat` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div style="height:420px">
  <div class="ld-chat" data-status="ready">
    <section aria-label="Conversation" tabindex="0" class="ld-chat-viewport">
      <div class="ld-chat-content">
        <div class="ld-chat-messages">
          <article class="ld-chat-msg" data-role="user" data-message-id="u1" aria-labelledby="_chat-R_2l_">
            <div class="ld-chat-body">
              <div class="ld-chat-bubble">
                <h2 id="_chat-R_2l_" class="ld-chat-author">You</h2>
                <p class="ld-chat-text">What’s left on my calendar this week?</p>
              </div>
              <div class="ld-chat-actions"><button type="button" aria-label="Edit “What’s left on my calendar this…”" class="ld-btn ld-btn-plain ld-btn-sm">Edit</button></div>
            </div>
          </article>
          <article class="ld-chat-msg" data-role="assistant" data-message-id="a1" aria-labelledby="_chat-R_4l_"><span class="ld-avatar ld-chat-avatar" aria-hidden="true">D</span>
            <div class="ld-chat-body">
              <div class="ld-chat-parts">
                <h2 id="_chat-R_4l_" class="ld-chat-author">Daybook</h2>
                <ol class="ld-chat-steps">
                  <li class="ld-chat-step" data-state="output-available">
                    <div data-closed=""><button type="button" tabindex="0" aria-expanded="false" class="ld-chat-step-head"><svg class="ld-chat-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg><span class="ld-chat-step-verb">Get calendar</span><span class="ld-status ld-status-positive ld-chat-step-state"><span class="ld-status-dot" aria-hidden="true"></span>Done</span></button></div>
                  </li>
                </ol>
                <div class="ld-chat-md">
                  <p>You have <strong>4 meetings</strong> left, and Thursday afternoon is the busiest stretch.</p>
                </div>
              </div>
              <div class="ld-chat-actions"><button type="button" aria-label="Copy “You have 4 meetings left, and…”" class="ld-btn ld-btn-plain ld-btn-sm">Copy</button></div>
            </div>
          </article>
        </div>
        <div class="ld-chat-spacer" aria-hidden="true"></div>
      </div>
    </section>
    <div class="ld-chat-foot">
      <p role="status" class="ld-sr-only"></p>
      <p role="status" class="ld-chat-note ld-sr-only"></p>
      <form class="ld-chat-composer">
        <div class="ld-chat-box"><label for="_chat-R_n_-field" class="ld-sr-only">Message</label><textarea id="_chat-R_n_-field" class="ld-chat-field" rows="1" placeholder="Message Daybook…" aria-describedby="_chat-R_n_-keys"></textarea><span id="_chat-R_n_-keys" class="ld-sr-only">Enter sends, and Shift+Enter starts a new line.</span>
          <div class="ld-chat-tools"><button type="submit" aria-label="Send" class="ld-btn ld-btn-filled ld-btn-icononly ld-chat-send"><span class="ld-btn-icon" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></span></button></div>
        </div>
      </form>
    </div>
  </div>
</div>
```

### StatusList

A list of items that may need a look, worst first, each ending in its status in words, with an empty text when there's nothing to list.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `React.ReactNode` |  | The list's heading, such as "Needs attention". |
| `summary` | `React.ReactNode` |  | The one-line takeaway beside the heading, such as "2 failed, 1 would change". |
| `items` (required) | `StatusItem[]` |  |  |
| `empty` | `React.ReactNode` |  | Shown in place of the rows when no item is listed. Default “Nothing needs a look.” |
| `subtitleLines` | `1 \| 2 \| 'all'` | `2` | Lines each subtitle shows before it ends in an ellipsis: 1, 2 or `'all'`. Default 2. |
| `headingLevel` | `2 \| 3 \| 4 \| 5 \| 6` | `2` | Heading level for `title`. Default 2. |
| `footer` | `React.ReactNode` |  |  |
| `className` | `string` |  |  |

#### Accessibility

- A ListGroup of items that may need a look, worst first: `critical`, then `caution`, `neutral` and `positive`. Each row ends in its status as StatusText, and the group shows `empty` when there's nothing to list.
- Renders a `<section>`, with `<h2>`.
- ARIA it sets: `aria-labelledby`.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { StatusList, type StatusItem } from '@/components/lede/blocks/status-list';

export function NeedsAttention({ items }: { items: StatusItem[] }) {
  const failed = items.filter((i) => i.tone === 'critical').length;
  return (
    <StatusList
      title="Needs attention"
      summary={items.length ? `${failed} failed of ${items.length}` : undefined}
      items={items}
      empty="Nothing needs a look. Every host deployed and checked in."
    />
  );
}
```

#### HTML

With scripts, `window.Lede.StatusList` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<section class="ld-list" aria-labelledby="_status-list-R_0_">
  <header class="ld-list-header">
    <h2 id="_status-list-R_0_" class="ld-list-title">Needs attention</h2>
    <p class="ld-list-summary">1 failed of 2</p>
  </header>
  <ul class="ld-list-body">
    <li class="ld-row-wrap" data-row-id="web-01">
      <div class="ld-row"><span class="ld-row-primary"><span class="ld-row-main"><span class="ld-row-title">web-01</span><span class="ld-row-subtitle" data-lines="2">Deploy failed on the health check</span></span><span class="ld-row-value"><span class="ld-status ld-status-critical"><span class="ld-status-dot" aria-hidden="true"></span>Failed</span></span></span></div>
    </li>
    <li class="ld-row-wrap" data-row-id="db-primary">
      <div class="ld-row"><span class="ld-row-primary"><span class="ld-row-main"><span class="ld-row-title">db-primary</span><span class="ld-row-subtitle" data-lines="2">Disk 86% full</span></span><span class="ld-row-value"><span class="ld-status ld-status-caution"><span class="ld-status-dot" aria-hidden="true"></span>Low disk</span></span></span></div>
    </li>
  </ul>
</section>
```

### WorkbenchShell

A top bar over three panels that fill the window, for tools where people keep several things in view. Side panels collapse and resize, and narrow screens show one panel at a time.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `brand` (required) | `React.ReactNode` |  | Product name, wordmark or a link out, at the start of the top bar. |
| `title` (required) | `React.ReactNode` |  | The screen's title, in the top bar: its one `<h1>`, which stays exposed whichever panels are showing. |
| `start` (required) | `WorkbenchPanel` |  | The start panel, on the left, a named `<nav>`: what can be opened. On narrow screens, following a link here shows main. |
| `end` (required) | `WorkbenchPanel` |  | The end panel, on the right, a named `<aside>`: what supports the work. |
| `children` (required) | `React.ReactNode` |  | The center panel, inside `<main>`. |
| `mainLabel` | `string` | `Content` | Names the center panel and its switcher option. Default `'Content'`. |
| `panel` | `WorkbenchRegion` |  | The panel showing on a narrow screen, where one shows at a time. Unset, the shell keeps it: main at first, then what the switcher picks, and main again when a link in the start panel is followed or the skip link is used. |
| `onPanelChange` | `(panel: WorkbenchRegion) => void` |  | Called with the next panel when the switcher, a followed link in the start panel or the skip link changes it. |
| `actions` | `React.ReactNode` |  | One or two controls at the end of the top bar. |
| `storageKey` | `string` |  | Remembers the widths asked for, the collapsed state and the widths drawn after the last resize under this `localStorage` key. Read on mount and whenever the key changes. Tabs don't sync: each saves its own changes, and the last to save wins. |
| `mainId` | `string` | `main` | The `<main>`'s id, which the skip link targets. Default `'main'`; give each shell its own when a page has two. |
| `focusOnMount` | `boolean` | `true` | Moves focus to the `<h1>` on mount, as a route change to this screen should. Default `true`. `false` leaves focus where it is, for a shell that mounts inside a screen that already handles focus. |
| `labels` | `Partial<WorkbenchShellLabels>` |  | Words to use in place of the English defaults in `workbenchShellLabels`. |
| `className` | `string` |  |  |

#### Accessibility

- Page layout for tools, as in an IDE: a top bar, with the skip link, over a `<nav>`, a `<main>` and an `<aside>` side by side that fill the window. Each panel scrolls alone and the page doesn't. Side panels collapse from the top bar and resize from their dividers, and main keeps a usable width whatever they do. Narrow screens show one panel at a time, chosen with a SegmentedControl, and the rest are `display: none`. Router-agnostic: links in the panels are the caller's. The start panel is on the left, or on the right in a right-to-left page, and the dividers' arrow keys and drags follow where each panel is drawn. The server's markup shows main alone on a narrow screen, as the first render after it does.
- Renders a `<div>`, with `<h1>` and `<h2>`.
- Roles: `separator`.
- ARIA it sets: `aria-label`, `aria-expanded`, `aria-controls`, `aria-labelledby`, `aria-current`, `aria-orientation`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax`, `aria-valuetext`.
- `<button>`: Tab reaches it; Enter and Space press it.
- `<a href>`: Tab reaches it; Enter follows it.
- Radio group: Tab reaches the checked option; the arrow keys move and check, and the `<legend>` names the group.
- `<nav>`: a landmark, named by its `aria-label`.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { WorkbenchShell } from '@/components/lede/blocks/workbench-shell';
import { ListGroup, ListRow } from '@/components/lede/list';

// Three panels that fill the window. The side panels collapse and resize, and remember both under storageKey.
export function Editor() {
  return (
    <WorkbenchShell
      brand="Daybook"
      title="Q4 plan"
      storageKey="editor-panels"
      start={{ label: 'Files', content: <ListGroup title="Files"><ListRow title="Q4 plan" href="/files/q4" current /><ListRow title="Budget" href="/files/budget" /></ListGroup> }}
      end={{ label: 'Details', content: <p>Edited today by Sam.</p> }}
    >
      <p>Revenue grows 12% on the new pricing.</p>
    </WorkbenchShell>
  );
}
```

#### HTML

With scripts, `window.Lede.WorkbenchShell` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div class="ld-wb">
  <header class="ld-wb-bar">
    <div class="ld-wb-row"><button type="button" aria-label="Files panel" aria-expanded="true" aria-controls="_workbench-shell-R_0_start" class="ld-btn ld-btn-plain ld-btn-icononly ld-wb-toggle"><span class="ld-btn-icon" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5"></rect><path d="M8 3.5v13H5A2.5 2.5 0 0 1 2.5 14V6A2.5 2.5 0 0 1 5 3.5z" fill="currentColor"></path></svg></span></button>
      <div class="ld-wb-brand">Daybook</div>
      <h1 tabindex="-1" class="ld-wb-title">Q4 plan</h1><a class="ld-skip" href="#main">Skip to content</a><button type="button" aria-label="Details panel" aria-expanded="true" aria-controls="_workbench-shell-R_0_end" class="ld-btn ld-btn-plain ld-btn-icononly ld-wb-toggle"><span class="ld-btn-icon" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5"></rect><path d="M12 3.5v13h3a2.5 2.5 0 0 0 2.5-2.5V6A2.5 2.5 0 0 0 15 3.5z" fill="currentColor"></path></svg></span></button>
    </div>
    <div class="ld-wb-switch">
      <fieldset class="ld-seg ld-seg-block">
        <legend class="ld-sr-only">Panel</legend><span class="ld-seg-thumb" aria-hidden="true" style="--ld-seg-n:3;--ld-seg-i:1"></span><label class="ld-seg-item"><input type="radio" class="ld-seg-input" name="_workbench-shell-R_j_" value="start"/><span class="ld-seg-label">Files</span></label><label class="ld-seg-item"><input type="radio" class="ld-seg-input" name="_workbench-shell-R_j_" checked="" value="main"/><span class="ld-seg-label">Content</span></label><label class="ld-seg-item"><input type="radio" class="ld-seg-input" name="_workbench-shell-R_j_" value="end"/><span class="ld-seg-label">Details</span></label>
      </fieldset>
    </div>
  </header>
  <div class="ld-wb-body">
    <nav id="_workbench-shell-R_0_start" class="ld-wb-panel" aria-label="Files" tabindex="-1" style="--ld-wb-width:280px">
      <section class="ld-list" aria-labelledby="_workbench-shell-R_d_">
        <header class="ld-list-header">
          <h2 id="_workbench-shell-R_d_" class="ld-list-title">Files</h2>
        </header>
        <ul class="ld-list-body">
          <li class="ld-row-wrap">
            <div class="ld-row"><a class="ld-row-primary ld-row-target" href="/files/q4" aria-current="page"><span class="ld-row-main"><span class="ld-row-title">Q4 plan</span></span></a><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
          </li>
          <li class="ld-row-wrap">
            <div class="ld-row"><a class="ld-row-primary ld-row-target" href="/files/budget"><span class="ld-row-main"><span class="ld-row-title">Budget</span></span></a><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
          </li>
        </ul>
      </section>
    </nav>
    <main id="main" class="ld-wb-main" aria-label="Content panel" tabindex="-1">
      <div role="separator" tabindex="0" class="ld-wb-sep" aria-orientation="vertical" aria-label="Resize Files" aria-controls="_workbench-shell-R_0_start" aria-valuenow="280" aria-valuemin="200" aria-valuemax="480" aria-valuetext="280 pixels wide"></div>
      <section class="ld-wb-content" aria-label="Content" tabindex="0">
        <p>Revenue grows 12% on the new pricing.</p>
      </section>
      <div role="separator" tabindex="0" class="ld-wb-sep" aria-orientation="vertical" aria-label="Resize Details" aria-controls="_workbench-shell-R_0_end" aria-valuenow="280" aria-valuemin="200" aria-valuemax="480" aria-valuetext="280 pixels wide"></div>
    </main>
    <aside id="_workbench-shell-R_0_end" class="ld-wb-panel" aria-label="Details" tabindex="0" style="--ld-wb-width:280px">
      <p>Edited today by Sam.</p>
    </aside>
  </div>
</div>
```

### DataTable

A `<table>` with sorting, selection up to every matching row, row links, row actions and paging, plus loading, empty, error and stale states and an optional card layout for narrow containers. `useDataTable` is its model, on TanStack Table behind Lede's own types, for a layout of your own.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `caption` (required) | `React.ReactNode` |  |  |
| `view` | `TableView` |  | Controlled view. |
| `rows` (required) | `readonly Row[]` |  |  |
| `state` | `TableState` |  | What the table is showing and doing (see `TableState`). While `rows` is `'previous'`, the rows on screen are the last view's, so selection is inert: checking them, the page or "Select all" does nothing until this view's rows arrive. |
| `columns` (required) | `Column<Row>[]` |  | Keep this array stable: `defineColumns` at module scope, or `useMemo`. Rows are memoized against it, so a new array on every render re-renders every row and rebuilds the column model. Development builds warn when it does. |
| `getRowId` (required) | `(row: Row) => string` |  |  |
| `rowHeader` (required) | `string` |  | The column whose cells are `<th scope="row">`. |
| `defaultView` | `TableView` |  | Uncontrolled starting view. |
| `onViewChange` | `(view: TableView, change: ViewChange) => void` |  |  |
| `processing` | `'client' \| 'server'` | `client` | `'client'` sorts `rows`, and `'server'` shows them as given and reports view changes. Default `'client'`. |
| `selectionMode` | `'none' \| 'multiple'` |  |  |
| `selection` | `Selection` |  |  |
| `onSelectionChange` | `(selection: Selection) => void` |  |  |
| `total` | `Total` |  | Rows matching the view across all pages: a number, or `{ atLeast }` while counting. Drives "N of M" and "Select all M". |
| `paging` | `Paging` |  | Paging, rendered by DataTable. The hook reads its page, so rows that leave with a page change stay selected: pass it to `useDataTable` too when you render your own pager. In client mode a sort orders only the `rows` given, so a paged list that sorts as a whole sorts on the server, with `processing="server"`. |
| `locale` | `string` |  | A BCP 47 tag, such as `'en-US'`, for formatting and client-mode sorting. Default: the browser's locale. |
| `labels` | `Partial<DataTableLabels>` |  | Words to use in place of the English defaults in `dataTableLabels`; `useDataTable` reads `sorted`. Keep the object stable, at module scope or in `useMemo`: rows are memoized against it. Development builds warn when it isn't. |
| `noun` (required) | `Noun` |  | What a row is, singular and plural, for counts, the empty state and checkbox names. |
| `bulkActions` | `BulkAction[]` |  |  |
| `rowHref` | `(row: Row) => string` |  | Each row's link. Rendered in the row-header cell and stretched over the row. |
| `rowActions` | `(row: Row) => RowAction[]` |  | A visible ••• menu per row, read when it renders, so it reflects current state. Disabled actions stay listed with their reason. It's called during render, for every row on every render, so keep it cheap. Keep it stable with `useCallback`: the card layout's memoized rows take it as an input. |
| `swipeActions` | `boolean` |  | Opt-in touch swipe to reveal the row actions in the card layout. The menu is always there too. |
| `emptyState` | `React.ReactNode` |  | Shown when there are no rows. Default: "No {noun.other}". |
| `narrow` | `'cards' \| 'scroll'` | `scroll` | Below `narrowBelow`: `'cards'` renders a list of cards, and `'scroll'` keeps the table with a sticky first column. With `'scroll'`, when any column has no `width`, columns fit their content (a `width` becomes a minimum) and wrap only between words, the table scrolls sideways once they don't fit, and a `truncate` column keeps to half the table's width. Default `'scroll'`. |
| `narrowBelow` | `number` | `560` | Container width in px below which `narrow` applies. Default 560: about where five columns stop fitting. |
| `stickyFirstColumn` | `boolean` |  |  |
| `className` | `string` |  |  |

#### Accessibility

- Lede's data table: a real `<table>` with sortable headers, row links, selection with "Select all N", row actions, loading, empty, error and stale states, paging and a card layout for narrow containers. Data stays with the caller: with `processing="server"` the rows are shown as given, and view changes are reported for the caller to fetch.
- Renders a `<div>`.
- Roles: `status`.
- ARIA it sets: `aria-label`, `aria-sort`, `aria-describedby`, `aria-haspopup`, `aria-live`.
- `<button>`: Tab reaches it; Enter and Space press it.
- `<a href>`: Tab reaches it; Enter follows it.
- Checkbox: Space toggles it; `indeterminate` is read as mixed.
- `<table>`: header cells are `<th>`, so each cell is read with its column.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { useCallback } from 'react';
import { DataTable } from '@/components/lede/blocks/data-table';
import { defineColumns, type Selection } from '@/components/lede/blocks/use-data-table';
import type { RowAction } from '@/components/lede/list';

interface WorkItem { id: string; title: string; amount: number }

const money = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' });

// Module scope (or useMemo): rows are memoized against the column list. Development builds warn if it changes on
// every render. Each column's card option places it in the card layout for narrow containers.
const columns = defineColumns<WorkItem>([
  { id: 'id', label: 'ID', value: (r) => r.id, sortable: true, width: { min: 104 }, card: 1 },
  { id: 'title', label: 'Title', value: (r) => r.title, sortable: true, truncate: true, card: 'title' },
  // Cards show value as text, so it's the formatted amount; compare keeps the sort numeric.
  {
    id: 'amount', label: 'Amount', value: (r) => money.format(r.amount), compare: (a, b) => a.amount - b.amount,
    align: 'end', sortable: true, card: 2,
  },
]);

export function WorkTable({ items, onArchive }: { items: WorkItem[]; onArchive: (selection: Selection) => void }) {
  // Also stable: the card layout's rows are memoized against it.
  const rowActions = useCallback(
    (r: WorkItem): RowAction[] => [
      { label: 'Archive', tone: 'neutral', onSelect: () => onArchive({ kind: 'ids', ids: new Set([r.id]) }) },
    ],
    [onArchive],
  );
  return (
    <DataTable
      caption="Work items"
      noun={{ one: 'work item', other: 'work items' }}
      columns={columns}
      rows={items}
      getRowId={(r) => r.id}
      rowHeader="id"
      defaultView={{ sort: [{ columnId: 'amount', direction: 'descending' }] }}
      selectionMode="multiple"
      bulkActions={[{ label: 'Archive', onSelect: onArchive }]}
      rowHref={(r) => `/work/${r.id}`}
      rowActions={rowActions}
    />
  );
}
```

#### HTML

With scripts, `window.Lede.DataTable` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div class="ld-dt" data-layout="table">
  <div class="ld-dt-top">
    <p tabindex="-1" class="ld-dt-summary">3 work items</p>
    <p class="ld-dt-notice"><span role="status"></span></p>
  </div>
  <div class="ld-table-scroll">
    <table class="ld-table">
      <caption id="_data-table-R_3_" class="ld-table-caption">Work items</caption><colgroup><col/><col/><col/><col/><col/></colgroup>
      <thead class="ld-table-head">
        <tr class="ld-table-row">
          <th scope="col" class="ld-table-th ld-table-check"><span class="ld-checkbox"><input type="checkbox" class="ld-checkbox-input" aria-label="Select all work items shown"/><span class="ld-checkbox-box" aria-hidden="true"></span></span></th>
          <th scope="col" class="ld-table-th"><button type="button" class="ld-table-sort"><span class="ld-table-sort-label">ID</span><svg class="ld-table-sort-icon" viewBox="0 0 12 16" fill="none" aria-hidden="true"><path class="ld-table-sort-up" d="M3 6.5 6 3.5l3 3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path><path class="ld-table-sort-down" d="M3 9.5 6 12.5l3-3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path></svg></button></th>
          <th scope="col" class="ld-table-th"><button type="button" class="ld-table-sort"><span class="ld-table-sort-label">Title</span><svg class="ld-table-sort-icon" viewBox="0 0 12 16" fill="none" aria-hidden="true"><path class="ld-table-sort-up" d="M3 6.5 6 3.5l3 3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path><path class="ld-table-sort-down" d="M3 9.5 6 12.5l3-3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path></svg></button></th>
          <th scope="col" class="ld-table-th ld-table-end" aria-sort="descending" data-sort-direction="descending"><button type="button" class="ld-table-sort" aria-describedby="_data-table-R_3lb_"><span class="ld-table-sort-label">Amount</span><svg class="ld-table-sort-icon" viewBox="0 0 12 16" fill="none" aria-hidden="true"><path class="ld-table-sort-up" d="M3 6.5 6 3.5l3 3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path><path class="ld-table-sort-down" d="M3 9.5 6 12.5l3-3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path></svg></button><span id="_data-table-R_3lb_" hidden="">Sorted descending</span></th>
          <th scope="col" class="ld-table-th ld-table-actions"><span class="ld-sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody class="ld-table-body">
        <tr class="ld-table-row" data-row-id="WI-104">
          <td class="ld-table-td ld-table-check"><span class="ld-checkbox"><input type="checkbox" class="ld-checkbox-input" aria-label="Select WI-104"/><span class="ld-checkbox-box" aria-hidden="true"></span></span></td>
          <th scope="row" class="ld-table-rowheader"><a class="ld-table-link" data-row-link="" href="/work/WI-104">WI-104</a></th>
          <td class="ld-table-td"><span class="ld-table-trunc">Renew venue contract</span></td>
          <td class="ld-table-td ld-table-end">$4,200.00</td>
          <td class="ld-table-td ld-table-actions"><button type="button" tabindex="0" aria-haspopup="menu" id="base-ui-_data-table-R_3fb_" aria-label="More actions for WI-104" class="ld-table-more"><svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M2.4 10a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0M8.4 10a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0M14.4 10a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0"></path></svg></button></td>
        </tr>
        <tr class="ld-table-row" data-row-id="WI-106">
          <td class="ld-table-td ld-table-check"><span class="ld-checkbox"><input type="checkbox" class="ld-checkbox-input" aria-label="Select WI-106"/><span class="ld-checkbox-box" aria-hidden="true"></span></span></td>
          <th scope="row" class="ld-table-rowheader"><a class="ld-table-link" data-row-link="" href="/work/WI-106">WI-106</a></th>
          <td class="ld-table-td"><span class="ld-table-trunc">Book caterer</span></td>
          <td class="ld-table-td ld-table-end">$2,650.00</td>
          <td class="ld-table-td ld-table-actions"><button type="button" tabindex="0" aria-haspopup="menu" id="base-ui-_data-table-R_3nb_" aria-label="More actions for WI-106" class="ld-table-more"><svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M2.4 10a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0M8.4 10a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0M14.4 10a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0"></path></svg></button></td>
        </tr>
        <tr class="ld-table-row" data-row-id="WI-105">
          <td class="ld-table-td ld-table-check"><span class="ld-checkbox"><input type="checkbox" class="ld-checkbox-input" aria-label="Select WI-105"/><span class="ld-checkbox-box" aria-hidden="true"></span></span></td>
          <th scope="row" class="ld-table-rowheader"><a class="ld-table-link" data-row-link="" href="/work/WI-105">WI-105</a></th>
          <td class="ld-table-td"><span class="ld-table-trunc">Order badges</span></td>
          <td class="ld-table-td ld-table-end">$380.00</td>
          <td class="ld-table-td ld-table-actions"><button type="button" tabindex="0" aria-haspopup="menu" id="base-ui-_data-table-R_3vb_" aria-label="More actions for WI-105" class="ld-table-more"><svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M2.4 10a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0M8.4 10a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0M14.4 10a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0"></path></svg></button></td>
        </tr>
      </tbody>
    </table>
  </div>
  <p class="ld-sr-only" role="status" aria-live="polite"></p>
</div>
```

### useServerRows

The server-side row model for DataTable: pages fetched on demand and cached per view and page size, shown with Load more or as numbered pages. Duplicate requests merge and out-of-date ones are aborted, and an `{ atLeast }` total becomes exact once `fetchCount` answers or a short last page arrives.



#### Accessibility

- Renders a `<div>`.
- Roles: `status`.
- ARIA it sets: `aria-busy`.
- `<button>`: Tab reaches it; Enter and Space press it.
- `<table>`: header cells are `<th>`, so each cell is read with its column.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { useState } from 'react';
import { DataTable } from '@/components/lede/blocks/data-table';
import { defineColumns, type TableView } from '@/components/lede/blocks/use-data-table';
import { useServerRows, type ServerRowsResponse } from '@/components/lede/blocks/use-server-rows';

interface WorkItem { id: string; title: string }

const columns = defineColumns<WorkItem>([
  { id: 'id', label: 'ID', value: (r) => r.id, sortable: true },
  { id: 'title', label: 'Title', value: (r) => r.title, sortable: true },
]);

// A failed response must reject: fetch resolves on a 500, so check r.ok.
async function json<T>(r: Response): Promise<T> {
  if (!r.ok) throw new Error(`The server answered ${r.status}.`);
  return r.json() as Promise<T>;
}

// The hook fetches and caches the pages of the view on screen; spread what it returns onto the DataTable.
export function WorkItems() {
  const [view, setView] = useState<TableView>({ sort: [] });
  const server = useServerRows<WorkItem>({
    view,
    fetchRows: ({ offset, limit, signal }) => fetch(`/api/items?offset=${offset}&limit=${limit}`, { signal }).then((r) => json<ServerRowsResponse<WorkItem>>(r)),
  });
  return (
    <DataTable
      caption="Work items"
      noun={{ one: 'work item', other: 'work items' }}
      columns={columns}
      getRowId={(r) => r.id}
      rowHeader="id"
      processing="server"
      view={view}
      onViewChange={setView}
      {...server}
    />
  );
}
```

#### HTML

With scripts, `window.Lede.useServerRows` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div class="ld-dt" data-layout="table">
  <div class="ld-dt-top">
    <p tabindex="-1" class="ld-dt-summary">Loading work items…</p>
    <p class="ld-dt-notice"><span role="status"></span></p>
  </div>
  <div class="ld-table-scroll">
    <table class="ld-table" aria-busy="true">
      <caption id="_use-server-rows-R_3_" class="ld-table-caption">Work items</caption><colgroup><col/><col/></colgroup>
      <thead class="ld-table-head">
        <tr class="ld-table-row">
          <th scope="col" class="ld-table-th"><button type="button" class="ld-table-sort"><span class="ld-table-sort-label">ID</span><svg class="ld-table-sort-icon" viewBox="0 0 12 16" fill="none" aria-hidden="true"><path class="ld-table-sort-up" d="M3 6.5 6 3.5l3 3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path><path class="ld-table-sort-down" d="M3 9.5 6 12.5l3-3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path></svg></button></th>
          <th scope="col" class="ld-table-th"><button type="button" class="ld-table-sort"><span class="ld-table-sort-label">Title</span><svg class="ld-table-sort-icon" viewBox="0 0 12 16" fill="none" aria-hidden="true"><path class="ld-table-sort-up" d="M3 6.5 6 3.5l3 3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path><path class="ld-table-sort-down" d="M3 9.5 6 12.5l3-3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path></svg></button></th>
        </tr>
      </thead>
      <tbody class="ld-table-body">
        <tr class="ld-table-row ld-table-skeleton" aria-hidden="true">
          <td class="ld-table-td"><span class="ld-skel"></span></td>
          <td class="ld-table-td"><span class="ld-skel"></span></td>
        </tr>
        <tr class="ld-table-row ld-table-skeleton" aria-hidden="true">
          <td class="ld-table-td"><span class="ld-skel"></span></td>
          <td class="ld-table-td"><span class="ld-skel"></span></td>
        </tr>
        <tr class="ld-table-row ld-table-skeleton" aria-hidden="true">
          <td class="ld-table-td"><span class="ld-skel"></span></td>
          <td class="ld-table-td"><span class="ld-skel"></span></td>
        </tr>
        <tr class="ld-table-row ld-table-skeleton" aria-hidden="true">
          <td class="ld-table-td"><span class="ld-skel"></span></td>
          <td class="ld-table-td"><span class="ld-skel"></span></td>
        </tr>
        <tr class="ld-table-row ld-table-skeleton" aria-hidden="true">
          <td class="ld-table-td"><span class="ld-skel"></span></td>
          <td class="ld-table-td"><span class="ld-skel"></span></td>
        </tr>
        <tr class="ld-table-row ld-table-skeleton" aria-hidden="true">
          <td class="ld-table-td"><span class="ld-skel"></span></td>
          <td class="ld-table-td"><span class="ld-skel"></span></td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
```

## Components

### ThemeProvider

ThemeProvider sets scheme, contrast, accent, shape, density and glass for a subtree, and ThemeScope carries them into a portal. It also exports the accent `presets` and `pickOnColor`.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `scheme` | `'auto' \| 'inherit' \| 'light' \| 'dark'` |  | Unset inherits the nearest provider's, and is `'auto'` at the root. `'auto'` follows `prefers-color-scheme`. `'inherit'` copies the nearest provider's, or the nearest `[data-theme]` ancestor's when no provider is above. |
| `contrast` | `'auto' \| 'inherit' \| 'standard' \| 'high'` |  | Unset inherits the nearest provider's, and is `'auto'` at the root. `'auto'` follows `prefers-contrast: more`, and `'high'` selects the `-hc` theme. `'inherit'` copies the nearest provider's, or the nearest `[data-theme]` ancestor's when no provider is above. |
| `accent` | `Preset \| (string & {})` |  | A preset name, or a hex color (`#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa`), for which `--primary-foreground` is picked for you, from the color's opaque value. Another CSS color gets no pick: pass `accentForeground` with it. Unset inherits the nearest provider's. |
| `accentForeground` | `string` |  | Text color on primary fills, for a custom accent when the automatic pick is wrong. Inherited along with `accent`. |
| `shape` | `'soft' \| 'crisp' \| 'square'` |  | Corners, from roundest to squarest. `square` has no capsules. Unset inherits the nearest provider's, or `:root`'s when no provider sets one. A provider that turns a look off (`look="lede"`) starts from Lede's corners: give it a shape of its own to keep one. |
| `density` | `'regular' \| 'compact' \| 'touch'` |  | Control heights, for buttons, fields and table hit targets. `'touch'` is for screens used with a finger: no control is shorter than `--size-hit-min`, 44px. List rows and bar items keep `--size-hit-min` in every density. Unset inherits the nearest provider's, or `:root`'s when no provider sets one. A provider that turns a look off starts from Lede's density: give it one of its own to keep one. |
| `glass` | `'regular' \| 'solid'` |  | Glass material. Unset inherits the nearest provider's, and is `'regular'` at the root. Under `prefers-reduced-transparency`, glass draws as `solid`. |
| `look` | `'lede' \| (string & {})` |  | A whole visual style over the same components, such as `'brutal'`, keyed on `data-look`: it applies once the look's CSS is on the page, from the `@lede/look-skeuo`, `@lede/look-brutal` or `@lede/look-broadsheet` registry item. It sets its own colors, corners, type, edges and depth; an accent picked here still replaces its accent, and high contrast keeps Lede's -hc palette. Unset inherits the nearest provider's. `'lede'` turns a look off, and Lede's tokens apply again inside it. |
| `surface` | `'none' \| 'base' \| 'grouped'` | `none` | The wrapper's background. Default `'none'`. |
| `tokens` | `Record<string, string>` |  | Token values by name, such as `{ radius: '18px' }`, set on the wrapper and carried into its portals. A nested provider sets Lede's tokens again for its subtree, so pass the same `tokens` to it to keep them there. |

#### Accessibility

- Sets scheme, contrast, accent, shape, density, glass and look for its subtree. Providers nest, and everything inside one follows the nearest: Lede's tokens, motion set through `tokens`, high contrast, `glass="solid"` and `dark:` utilities.
- Renders a `<div>`.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import type { ReactNode } from 'react';
import { ThemeProvider } from '@/components/lede/theme-provider';

// Wrap the app once. A nested ThemeProvider rethemes a subtree and inherits what it leaves unset.
export function App({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider surface="grouped" accent="blue">
      {children}
      <ThemeProvider scheme="dark" accent="orange">
        <p>Dark and orange, whatever the page uses.</p>
      </ThemeProvider>
    </ThemeProvider>
  );
}
```

#### HTML

With scripts, `window.Lede.ThemeProvider` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div class="ld-theme" data-theme="light" data-glass="regular" style="--primary:var(--preset-blue)" data-surface="grouped">
  <p>The page’s own theme, from the reader’s settings.</p>
  <div class="ld-theme dark" data-theme="dark" data-glass="regular" style="--primary:var(--preset-orange)" data-surface="none">
    <p>Dark and orange, whatever the page uses.</p>
  </div>
</div>
```

### Button

A native `<button>`, or an `<a>` when given `href`, in five variants. `buttonClass` gives an element of your own the same classes.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'filled' \| 'tinted' \| 'gray' \| 'plain' \| 'glass'` | `gray` | `'filled'` for the one prominent action, `'tinted'` for secondary emphasis, `'gray'` for the rest, `'plain'` for text only and `'glass'` over media. Default `'gray'`. |
| `size` | `'sm' \| 'md' \| 'lg'` |  |  |
| `shape` | `'capsule' \| 'rounded'` | `capsule` | Default `'capsule'`. |
| `tone` | `ToneSubset<'primary' \| 'critical'>` |  | `'critical'` for destructive actions. |
| `icon` | `React.ReactNode` |  | Inline SVG drawn in `currentColor`. With no children the control is square: give it `aria-label`. |
| `block` | `boolean` |  | Full width. |
| `ref` | `ButtonRef<HTMLButtonElement>` |  |  |

#### Variants and states

Each rendered by the React component with one prop changed,.

##### `variant`

| | HTML |
| --- | --- |
| `variant="filled"` | `<button type="button" class="ld-btn ld-btn-filled">Save</button>` |
| `variant="tinted"` | `<button type="button" class="ld-btn ld-btn-tinted">Save</button>` |
| `variant="gray"` | `<button type="button" class="ld-btn ld-btn-gray">Save</button>` |
| `variant="plain"` | `<button type="button" class="ld-btn ld-btn-plain">Save</button>` |
| `variant="glass"` | `<button type="button" class="ld-btn ld-btn-glass ld-glass">Save</button>` |

##### `size`

| | HTML |
| --- | --- |
| `size="sm"` | `<button type="button" class="ld-btn ld-btn-gray ld-btn-sm">Save</button>` |
| `size="md"` | `<button type="button" class="ld-btn ld-btn-gray">Save</button>` |
| `size="lg"` | `<button type="button" class="ld-btn ld-btn-gray ld-btn-lg">Save</button>` |

##### `shape`

| | HTML |
| --- | --- |
| `shape="capsule"` | `<button type="button" class="ld-btn ld-btn-gray">Save</button>` |
| `shape="rounded"` | `<button type="button" class="ld-btn ld-btn-gray ld-btn-rounded">Save</button>` |

##### `tone`

| | HTML |
| --- | --- |
| `tone="primary"` | `<button type="button" class="ld-btn ld-btn-gray">Save</button>` |
| `tone="critical"` | `<button type="button" class="ld-btn ld-btn-gray ld-btn-critical">Save</button>` |

##### States

| | HTML |
| --- | --- |
| `disabled` | `<button type="button" disabled="" class="ld-btn ld-btn-gray">Save</button>` |

#### Accessibility

- A native `<button>`, or a native `<a>` when given `href`. HTML attributes and `ref` go on that element.
- Renders a `<button>`.
- `<button>`: Tab reaches it; Enter and Space press it.
- `<a href>`: Tab reaches it; Enter follows it.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { Button } from '@/components/lede/button';

export function SaveBar({ onSave }: { onSave: () => void }) {
  return (
    <div>
      <Button variant="filled" onClick={onSave}>Save</Button>
      <Button variant="plain" href="/help/saving">Learn more</Button>
    </div>
  );
}
```

#### HTML

With scripts, `window.Lede.Button` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div><button type="button" class="ld-btn ld-btn-filled">Save</button><a href="/help/saving" class="ld-btn ld-btn-plain">Learn more</a></div>
```

### SegmentedControl

A native `<fieldset>` of radio inputs, with a thumb that slides to the checked option.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The group's accessible name, rendered as a visually hidden `<legend>`. |
| `options` (required) | `Array<SegmentedOption \| string>` |  |  |
| `value` | `string` |  |  |
| `defaultValue` | `string` |  |  |
| `onValueChange` | `(value: string) => void` |  |  |
| `name` | `string` |  | Form field name. Defaults to a generated id. |
| `form` | `string` |  | The form the radios belong to, by id, when the control sits outside it. |
| `required` | `boolean` |  | A choice is needed before the form submits. |
| `size` | `'sm' \| 'md'` |  |  |
| `block` | `boolean` |  |  |

#### Variants and states

Each rendered by the React component with one prop changed,.

##### `size`

| | HTML |
| --- | --- |
| `size="sm"` | `<fieldset class="ld-seg ld-seg-sm"><legend class="ld-sr-only">Range</legend><span class="ld-seg-thumb" aria-hidden="true" style="--ld-seg-n:3;--ld-seg-i:1"></span><label class="ld-seg-item"><input type="radio" class="ld-seg-input" name="_segmented-control-14-R_0_" value="Day"/><span class="ld-seg-label">Day</span></label><label class="ld-seg-item"><input type="radio" class="ld-seg-input" name="_segmented-control-14-R_0_" checked="" value="Week"/><span class="ld-seg-label">Week</span></label><label class="ld-seg-item"><input type="radio" class="ld-seg-input" name="_segmented-control-14-R_0_" value="Month"/><span class="ld-seg-label">Month</span></label></fieldset>` |
| `size="md"` | `<fieldset class="ld-seg"><legend class="ld-sr-only">Range</legend><span class="ld-seg-thumb" aria-hidden="true" style="--ld-seg-n:3;--ld-seg-i:1"></span><label class="ld-seg-item"><input type="radio" class="ld-seg-input" name="_segmented-control-15-R_0_" value="Day"/><span class="ld-seg-label">Day</span></label><label class="ld-seg-item"><input type="radio" class="ld-seg-input" name="_segmented-control-15-R_0_" checked="" value="Week"/><span class="ld-seg-label">Week</span></label><label class="ld-seg-item"><input type="radio" class="ld-seg-input" name="_segmented-control-15-R_0_" value="Month"/><span class="ld-seg-label">Month</span></label></fieldset>` |

#### Accessibility

- A native `<fieldset>` of radio inputs: arrow keys, form submission and screen-reader semantics come from the browser. It fits the width its container gives it, narrowing its labels' insets and then stacking them. An `auto` grid track that holds it, or a flex item holding it without `min-width: 0`, gives it its labels' full width, so it can't fit. `name`, `form` and `required` go on each radio; other HTML attributes and `ref` go on the `<fieldset>`.
- Renders a `<fieldset>`.
- Radio group: Tab reaches the checked option; the arrow keys move and check, and the `<legend>` names the group.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { useState } from 'react';
import { SegmentedControl } from '@/components/lede/segmented-control';

export function RangePicker() {
  const [range, setRange] = useState('Week');
  return <SegmentedControl label="Range" options={['Day', 'Week', 'Month']} value={range} onValueChange={setRange} />;
}
```

#### HTML

With scripts, `window.Lede.SegmentedControl` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<fieldset class="ld-seg">
  <legend class="ld-sr-only">Range</legend><span class="ld-seg-thumb" aria-hidden="true" style="--ld-seg-n:3;--ld-seg-i:1"></span><label class="ld-seg-item"><input type="radio" class="ld-seg-input" name="_segmented-control-R_0_" value="Day"/><span class="ld-seg-label">Day</span></label><label class="ld-seg-item"><input type="radio" class="ld-seg-input" name="_segmented-control-R_0_" checked="" value="Week"/><span class="ld-seg-label">Week</span></label><label class="ld-seg-item"><input type="radio" class="ld-seg-input" name="_segmented-control-R_0_" value="Month"/><span class="ld-seg-label">Month</span></label>
</fieldset>
```

### Switch

A Base UI Switch in an enclosing `<label>`, where Enter presses its form's default button, as in a checkbox. Given a `name`, it submits with a form through a hidden native input.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` | `boolean` |  |  |
| `defaultChecked` | `boolean` |  |  |
| `onCheckedChange` | `(checked: boolean) => void` |  |  |
| `label` | `React.ReactNode` |  | Visible label. The whole `<label>` is the target. Without it, pass `aria-label`. |
| `disabled` | `boolean` |  |  |
| `readOnly` | `boolean` |  | Can't be changed, though it still takes focus and submits. |
| `name` | `string` |  | Form field name. Base UI keeps a hidden native checkbox, so the value submits with the form. |
| `value` | `string` | `on` | The value submitted while it's on. Default `'on'`. |
| `uncheckedValue` | `string` |  | The value submitted while it's off. With none, nothing submits while it's off. |
| `required` | `boolean` |  | It must be on before the form submits. |
| `form` | `string` |  | The form it submits with, by id, when it sits outside that form. |
| `id` | `string` |  | On the hidden native checkbox, so `<label htmlFor>` names the switch. |
| `inputRef` | `React.Ref<HTMLInputElement>` |  | The hidden native checkbox. |
| `className` | `string` |  | On the wrapper. |
| `style` | `React.CSSProperties` |  | On the wrapper. |
| `hidden` | `boolean` |  | On the wrapper, so the label hides with the switch. |

#### Variants and states

Each rendered by the React component with one prop changed,.

##### States

| | HTML |
| --- | --- |
| `off` | `<label class="ld-switch"><span class="ld-switch-label">Wi-Fi</span><span data-unchecked="" role="switch" tabindex="0" id="base-ui-_switch-16-R_2_" aria-checked="false" class="ld-switch-track"><span data-unchecked="" class="ld-switch-knob"></span></span><input id="base-ui-_switch-16-R_2H1_" style="clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0;padding:0;width:1px;height:1px;margin:0;position:fixed;top:0;left:0" tabindex="-1" type="checkbox" aria-hidden="true"/></label>` |
| `disabled` | `<label class="ld-switch ld-switch-disabled"><span class="ld-switch-label">Wi-Fi</span><span data-disabled="" data-checked="" role="switch" tabindex="-1" aria-disabled="true" id="base-ui-_switch-17-R_2_" aria-checked="true" class="ld-switch-track"><span data-disabled="" data-checked="" class="ld-switch-knob"></span></span><input disabled="" id="base-ui-_switch-17-R_2H1_" style="clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0;padding:0;width:1px;height:1px;margin:0;position:fixed;top:0;left:0" tabindex="-1" type="checkbox" aria-hidden="true" checked=""/></label>` |

#### Accessibility

- Base UI Switch inside an enclosing `<label>`. Space toggles it, and Enter in a form presses the form's default button, as a native checkbox's does. Given a `name`, it submits with the form through its hidden native input. `className`, `style` and `hidden` go on the wrapper, the `<label>` or a `<span>` without one. Other HTML attributes and `ref` go on the `role="switch"` `<span>` that takes focus. `id` and the form props go on the hidden native checkbox, as Base UI places them, so a `<label htmlFor>` names the switch. A consumer's `onKeyDown` that calls `preventDefault` on Enter stops the implicit submit.
- Renders a `<label>`.
- Roles: `switch`.
- ARIA it sets: `aria-checked`.
- `role="switch"`: Space toggles it, and its state is read as on or off.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { useState } from 'react';
import { Switch } from '@/components/lede/switch';

export function WifiSetting() {
  const [on, setOn] = useState(true);
  return <Switch label="Wi-Fi" checked={on} onCheckedChange={setOn} />;
}
```

#### HTML

With scripts, `window.Lede.Switch` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<label class="ld-switch"><span class="ld-switch-label">Wi-Fi</span><span data-checked="" role="switch" tabindex="0" id="base-ui-_switch-R_2_" aria-checked="true" class="ld-switch-track"><span data-checked="" class="ld-switch-knob"></span></span><input id="base-ui-_switch-R_2H1_" style="clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0;padding:0;width:1px;height:1px;margin:0;position:fixed;top:0;left:0" tabindex="-1" type="checkbox" aria-hidden="true" checked=""/></label>
```

### TextField

A labeled `<input>`, or a `<textarea>` when given `rows`, on Base UI Field, with its hint and error wired up for assistive tech.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `React.ReactNode` |  |  |
| `hint` | `React.ReactNode` |  | Helper text, linked to the input with `aria-describedby`. |
| `error` | `React.ReactNode` |  | Error message. It marks the field invalid and replaces the hint. Word it as the fix, such as "Enter your name." |
| `size` | `'md' \| 'lg'` |  |  |
| `className` | `string` |  | On the wrapper `<div>` that holds the label, the field and the hint. |
| `ref` | `React.Ref<HTMLInputElement>` |  |  |

#### Variants and states

Each rendered by the React component with one prop changed,.

##### `size`

| | HTML |
| --- | --- |
| `size="md"` | `<div class="ld-field"><label id="base-ui-_text-field-18-R_3_" for="base-ui-_text-field-18-R_0_" class="ld-field-label">Email</label><input id="base-ui-_text-field-18-R_0_" class="ld-field-input"/><p id="base-ui-_text-field-18-R_7_" class="ld-field-hint">Receipts go here.</p></div>` |
| `size="lg"` | `<div class="ld-field ld-field-lg"><label id="base-ui-_text-field-19-R_3_" for="base-ui-_text-field-19-R_0_" class="ld-field-label">Email</label><input id="base-ui-_text-field-19-R_0_" class="ld-field-input"/><p id="base-ui-_text-field-19-R_7_" class="ld-field-hint">Receipts go here.</p></div>` |

##### States

| | HTML |
| --- | --- |
| `error` | `<div data-invalid="" class="ld-field"><label data-invalid="" id="base-ui-_text-field-20-R_3_" for="base-ui-_text-field-20-R_0_" class="ld-field-label">Email</label><input data-invalid="" id="base-ui-_text-field-20-R_0_" aria-invalid="true" class="ld-field-input"/><div data-invalid="" id="base-ui-_text-field-20-R_7_" class="ld-field-hint">Enter the whole address, like sam@example.com.</div></div>` |

#### Accessibility

- Base UI Field: a real `<label>` and a real `<input>` or `<textarea>`, with the hint and error wired up for assistive tech. In a `<form noValidate>`, a Base UI Form's included, Enter submits without running the field's own checks, so a `type="email"` field never turns invalid with no message to say why. A Base UI Form still runs them on submit.
- Renders a `<div>`.
- Text field: its `<label>` names it, and the hint or error is its description.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { TextField } from '@/components/lede/text-field';

export function ContactFields({ emailError }: { emailError?: string }) {
  return (
    <>
      <TextField label="Display name" name="name" autoComplete="name" hint="Shown to people you share with." />
      <TextField label="Email" name="email" type="email" autoComplete="email" error={emailError} />
    </>
  );
}
```

#### HTML

With scripts, `window.Lede.TextField` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div class="ld-field"><label id="base-ui-_text-field-R_d_" for="base-ui-_text-field-R_1_" class="ld-field-label">Display name</label><input id="base-ui-_text-field-R_1_" autoComplete="name" class="ld-field-input" name="name"/>
  <p id="base-ui-_text-field-R_t_" class="ld-field-hint">Shown to people you share with.</p>
</div>
<div class="ld-field"><label id="base-ui-_text-field-R_e_" for="base-ui-_text-field-R_2_" class="ld-field-label">Email</label><input id="base-ui-_text-field-R_2_" type="email" autoComplete="email" class="ld-field-input" name="email"/></div>
```

### SearchField

An `<input type="search">` with a visually hidden label and a clear button. Escape clears its text, and on an empty field goes on to PageHeader's `backOnEscape`.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The field's name for assistive tech, such as "Filter hosts". It's a real `<label>`, visually hidden. |
| `value` | `string` |  | Controlled text. |
| `defaultValue` | `string` |  | Text at first, when uncontrolled. Default `''`. |
| `onValueChange` | `(value: string) => void` |  | Runs with the new text on every change: typing, the clear button and Escape. |
| `placeholder` | `string` |  | Text shown while the field is empty. Default the `label`. |
| `size` | `'md' \| 'lg'` |  |  |
| `className` | `string` |  | On the wrapper `<div>` that holds the label, the field and the clear button. |
| `ref` | `React.Ref<HTMLInputElement>` |  |  |

#### Accessibility

- An `<input type="search">` with a visually hidden `<label>` and a clear button that shows while it holds text. Escape clears the text and keeps focus; on an empty field Escape goes on to the screen, so PageHeader's `backOnEscape` backs out. Clearing returns focus to the field.
- Renders a `<div>`, with `<h2>`.
- ARIA it sets: `aria-labelledby`.
- `<a href>`: Tab reaches it; Enter follows it.
- Text field: its `<label>` names it, and the hint or error is its description.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import * as React from 'react';
import { ListGroup, ListRow } from '@/components/lede/list';
import { SearchField } from '@/components/lede/search-field';

export function HostList({ hosts }: { hosts: { id: string; name: string }[] }) {
  const [query, setQuery] = React.useState('');
  const shown = hosts.filter((h) => h.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      <SearchField label="Filter hosts" value={query} onValueChange={setQuery} />
      <ListGroup title="Hosts" summary={query ? `${shown.length} of ${hosts.length}` : `${hosts.length}`}>
        {shown.map((h) => <ListRow key={h.id} title={h.name} href={`/hosts/${h.id}`} />)}
      </ListGroup>
    </>
  );
}
```

#### HTML

With scripts, `window.Lede.SearchField` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div class="ld-field ld-search"><label class="ld-sr-only" for="_search-field-R_1_">Filter hosts</label>
  <div class="ld-search-box"><svg class="ld-search-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.75"></circle><path d="m11 11 3.5 3.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"></path></svg><input id="_search-field-R_1_" placeholder="Filter hosts" autoComplete="off" type="search" class="ld-field-input ld-search-input" value=""/></div>
</div>
<section class="ld-list" aria-labelledby="_search-field-R_2_">
  <header class="ld-list-header">
    <h2 id="_search-field-R_2_" class="ld-list-title">Hosts</h2>
    <p class="ld-list-summary">3</p>
  </header>
  <ul class="ld-list-body">
    <li class="ld-row-wrap">
      <div class="ld-row"><a class="ld-row-primary ld-row-target" href="/hosts/h1"><span class="ld-row-main"><span class="ld-row-title">web-01</span></span></a><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
    </li>
    <li class="ld-row-wrap">
      <div class="ld-row"><a class="ld-row-primary ld-row-target" href="/hosts/h2"><span class="ld-row-main"><span class="ld-row-title">web-02</span></span></a><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
    </li>
    <li class="ld-row-wrap">
      <div class="ld-row"><a class="ld-row-primary ld-row-target" href="/hosts/h3"><span class="ld-row-main"><span class="ld-row-title">db-primary</span></span></a><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
    </li>
  </ul>
</section>
```

### Avatar

An `<img>` with alt text, or initials on a tint when there's no picture or it fails to load.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` (required) | `string` |  | Whose avatar this is: the source of the initials and, unless `alt` is set, the text alternative. |
| `src` | `string` |  | Picture URL. With none, or if it fails to load, the initials show. |
| `alt` | `string` | `name` | Text alternative. Default `name`. Pass `""` when the name is already beside the avatar, so it isn't read twice. |
| `size` | `'md' \| 'lg'` | `md` | `'md'` fits ListRow's leading slot, and `'lg'` leads a profile. Default `'md'`. |
| `ref` | `React.Ref<HTMLImageElement \| HTMLSpanElement>` |  | The `<img>`, or the `<span>` of initials. It changes from one to the other when the image fails to load. |

#### Variants and states

Each rendered by the React component with one prop changed,.

##### `size`

| | HTML |
| --- | --- |
| `size="md"` | `<span class="ld-avatar" role="img" aria-label="Sam Rivera">SR</span>` |
| `size="lg"` | `<span class="ld-avatar ld-avatar-lg" role="img" aria-label="Sam Rivera">SR</span>` |

#### Accessibility

- A real `<img>` with alt text when there's a picture, and initials on a tint when there isn't. Other HTML attributes and `ref` go on whichever of the two renders, so the ref's element changes when the image fails. `loading`, `decoding`, `referrerPolicy` and `crossOrigin` go on the `<img>` alone.
- Renders a `<span>`.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { Avatar } from '@/components/lede/avatar';

export function Author({ name, picture }: { name: string; picture?: string }) {
  return (
    <p>
      {/* The name is beside it, so the picture's alt is empty. */}
      <Avatar name={name} src={picture} alt="" /> {name}
    </p>
  );
}
```

#### HTML

With scripts, `window.Lede.Avatar` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<p><span class="ld-avatar" aria-hidden="true">SR</span> Sam Rivera</p>
```

### Card

A surface for grouped content, rendered as a `<div>` or the element you pass to `render`. A child with the `ld-concentric` class keeps its corners concentric with the card's.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `'md' \| 'xl'` | `md` | Outer radius: `'md'` is `--radius-lg`, `'xl'` is `--radius-xl`. Default `'md'`. |
| `padding` | `'sm' \| 'md' \| 'lg'` | `sm` | Inner padding: `'sm'` is `--space-2`, `'md'` is `--space-4`, `'lg'` is `--space-6`. Default `'sm'`. A child with the `ld-concentric` class gets the card's radius less its padding. |
| `surface` | `'card' \| 'muted' \| 'glass'` |  |  |

#### Variants and states

Each rendered by the React component with one prop changed,.

##### `size`

| | HTML |
| --- | --- |
| `size="md"` | `<div class="ld-card">Storage: 42 GB available</div>` |
| `size="xl"` | `<div class="ld-card ld-card-xl">Storage: 42 GB available</div>` |

##### `padding`

| | HTML |
| --- | --- |
| `padding="sm"` | `<div class="ld-card">Storage: 42 GB available</div>` |
| `padding="md"` | `<div class="ld-card ld-card-pad-md">Storage: 42 GB available</div>` |
| `padding="lg"` | `<div class="ld-card ld-card-pad-lg">Storage: 42 GB available</div>` |

##### `surface`

| | HTML |
| --- | --- |
| `surface="glass"` | `<div class="ld-card ld-card-glass ld-glass">Storage: 42 GB available</div>` |
| `surface="card"` | `<div class="ld-card">Storage: 42 GB available</div>` |
| `surface="muted"` | `<div class="ld-card ld-card-muted">Storage: 42 GB available</div>` |

#### Accessibility

- A neutral `<div>` by default. Pass `render={<article />}` for a self-contained item, or `render={<section />}` for a titled region.
- Renders a `<div>`, with `<h3>`.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { Card } from '@/components/lede/card';

export function StorageCard({ available }: { available: number }) {
  return (
    <Card render={<article />} padding="md">
      <h3>Storage</h3>
      <p>{available} GB available</p>
    </Card>
  );
}
```

#### HTML

With scripts, `window.Lede.Card` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<article class="ld-card ld-card-pad-md">
  <h3>Storage</h3>
  <p>42 GB available</p>
</article>
```

### ListGroup

ListGroup is a `<section>` with a heading and a `<ul>` of ListRows. A ListRow is a link, a button, a static row or a row that opens its details, with leading and trailing slots and up to three actions in a ••• menu and a touch swipe, where a disabled action shows its reason.

#### ListGroup props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `React.ReactNode` |  | The group's heading: a real heading, `<h2>` by default, that names the section. |
| `summary` | `React.ReactNode` |  | The group's one-line takeaway beside the heading, such as "2 on" or "All up to date". It moves under the heading when the two don't fit. |
| `footer` | `React.ReactNode` |  |  |
| `empty` | `React.ReactNode` |  | Shown in place of the rows when there are none, such as "No hosts match" under a filter. Without it, a group with no rows still shows its empty list. |
| `headingLevel` | `2 \| 3 \| 4 \| 5 \| 6` | `2` | Heading level for `title`. Default 2. |
| `children` | `React.ReactNode` |  | ListRow elements. |
| `className` | `string` |  |  |

#### ListRow props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `React.ReactNode` |  |  |
| `subtitle` | `React.ReactNode` |  |  |
| `subtitleLines` | `1 \| 2 \| 'all'` | `1` | How many lines the subtitle shows before it ends in an ellipsis: 1, 2 or `'all'`. Default 1. |
| `value` | `React.ReactNode` |  | Trailing secondary value, such as "On". |
| `leading` | `React.ReactNode` |  | A 30px leading slot (`--size-leading`): an icon tile (`span.ld-tile`) or an Avatar. It is hidden from assistive tech. |
| `control` | `React.ReactNode` |  | A leading control, such as a selection Checkbox. It is exposed and sits above the row's link target. Beside a Checkbox, the line between rows starts where the title does; another control keeps the leading slot's inset. |
| `trailing` | `React.ReactNode` |  | Trailing control, such as a Switch. Leave `href` and `onClick` unset with it, since interactive elements don't nest. |
| `href` | `string` |  | Navigates: the row renders a real `<a>`. |
| `current` | `boolean` |  | The row's `href` is the page being shown, such as the open message. Adds `aria-current="page"`. |
| `onClick` | `(e: React.MouseEvent) => void` |  | Acts in place: the row renders a real `<button>`. Use `href` for navigation. With `href`, it runs on the link's click too. |
| `details` | `React.ReactNode` |  | Content the row opens below itself, inside the same `<li>`, such as a run's log. The row becomes a `<button aria-expanded>` that shows and hides it, and `href` is ignored. Find-in-page opens it too. |
| `open` | `boolean` |  | Whether `details` is shown, for a parent that controls it. |
| `defaultOpen` | `boolean` | `false` | Whether `details` is shown at first. Default `false`. |
| `onOpenChange` | `(open: boolean) => void` |  | Called with the new state when the row opens or closes its `details`. |
| `chevron` | `boolean` | `true` | Disclosure chevron. Default `true` when `href`, `onClick` or `details` is set. It points down while `details` shows. |
| `actions` | `RowAction[]` |  | Up to three actions: a ••• menu, revealed on hover and focus and always shown on a touch screen, and a touch swipe. Every action must also exist one level deeper. |
| `swipe` | `boolean` | `true` | The touch swipe shortcut for actions. Default `true`. The ••• menu is always there. |
| `actionsVisible` | `boolean` | `false` | Show the ••• button at rest. Default `false`, which reveals it on hover and focus, and always on a touch screen. |
| `actionsLabel` | `string` |  | Names the row on its ••• button when `title` is not a plain string. |
| `moreLabel` | `string` |  | Names the ••• button. Default "More actions for {the row's name}", or "More actions" without one. |
| `rowKey` | `string` |  | Written to `data-row-id`, so a parent can find the row again, such as to move focus to it. |
| `actionsOpen` | `boolean` |  | Controlled swipe reveal. |
| `onActionsOpenChange` | `(open: boolean) => void` |  |  |
| `className` | `string` |  |  |

#### Accessibility

- A `<section>`, a heading and a `<ul>`. The heading names the section for assistive tech.
- An `<li>` whose primary target is a real `<a>` (`href`) or `<button>` (`onClick`). The swipe is a touch and pen shortcut, through React Aria's `useMove`. An action that removes its row moves focus to the next row, else the one before, else the group's heading. A parent that moves focus itself after removing a row does it in a layout effect or inside `flushSync`, so its move comes first and the row leaves it there.
- Renders a `<section>`, with `<h2>`.
- Roles: `switch`.
- ARIA it sets: `aria-labelledby`, `aria-checked`, `aria-label`, `aria-haspopup`, `aria-expanded`.
- `<button>`: Tab reaches it; Enter and Space press it.
- `<a href>`: Tab reaches it; Enter follows it.
- `role="switch"`: Space toggles it, and its state is read as on or off.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { ListGroup, ListRow } from '@/components/lede/list';
import { Switch } from '@/components/lede/switch';

export function SyncSettings({ onDelete }: { onDelete: () => void }) {
  return (
    <ListGroup title="Sync" summary="On for 2 devices">
      <ListRow title="Appearance" value="Automatic" href="/settings/appearance" />
      <ListRow title="Sync across devices" trailing={<Switch aria-label="Sync across devices" defaultChecked />} />
      <ListRow title="Old laptop" href="/settings/devices/2" actions={[{ label: 'Delete', tone: 'critical', onSelect: onDelete }]} />
    </ListGroup>
  );
}
```

#### HTML

With scripts, `window.Lede.ListGroup` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<section class="ld-list" aria-labelledby="_list-R_0_">
  <header class="ld-list-header">
    <h2 id="_list-R_0_" class="ld-list-title">Sync</h2>
    <p class="ld-list-summary">On for 2 devices</p>
  </header>
  <ul class="ld-list-body">
    <li class="ld-row-wrap">
      <div class="ld-row"><a class="ld-row-primary ld-row-target" href="/settings/appearance"><span class="ld-row-main"><span class="ld-row-title">Appearance</span></span><span class="ld-row-value">Automatic</span></a><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
    </li>
    <li class="ld-row-wrap">
      <div class="ld-row"><span class="ld-row-primary"><span class="ld-row-main"><span class="ld-row-title">Sync across devices</span></span></span><span class="ld-row-trailing"><span class="ld-switch"><span data-checked="" role="switch" tabindex="0" id="base-ui-_list-R_3bl_" aria-checked="true" aria-label="Sync across devices" class="ld-switch-track"><span data-checked="" class="ld-switch-knob"></span></span><input id="base-ui-_list-R_3blH1_" style="clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0;padding:0;width:1px;height:1px;margin:0;position:fixed;top:0;left:0" tabindex="-1" type="checkbox" aria-hidden="true" checked=""/></span></span></div>
    </li>
    <li class="ld-row-wrap">
      <div class="ld-row" style="transform:translateX(0px)"><a class="ld-row-primary ld-row-target" href="/settings/devices/2"><span class="ld-row-main"><span class="ld-row-title">Old laptop</span></span></a><button type="button" tabindex="0" aria-haspopup="menu" aria-expanded="false" id="base-ui-_list-R_3cbt_" aria-label="More actions for Old laptop" class="ld-row-more"><svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="4" cy="10" r="1.6"></circle><circle cx="10" cy="10" r="1.6"></circle><circle cx="16" cy="10" r="1.6"></circle></svg></button><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
      <div class="ld-row-actions" aria-hidden="true"><button type="button" class="ld-row-action ld-row-action-critical">Delete</button></div>
    </li>
  </ul>
</section>
```

### CodeBlock

Code or a log in the mono type, with an optional caption, that scrolls once it outgrows its box. It reads ANSI colors as tokens through `ANSI_TOKENS`, `follow` keeps a streaming log's end in view, and a copy button in its corner copies the text. `CopyButton` copies any other text.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `string` |  | The code or log, as text. |
| `title` | `React.ReactNode` |  | Names the block in a caption above it, such as a file name or “Deploy log”. It also names the scroll area. |
| `label` | `string` |  | Names the scroll area when there is no `title`, or when `title` is not a plain string. |
| `overflow` | `'scroll' \| 'wrap'` | `scroll` | `'scroll'` keeps each line whole and scrolls sideways, and `'wrap'` breaks long lines. Default `'scroll'`. |
| `ansi` | `boolean` | `false` | Reads ANSI escape codes: colors show as the tokens in `ANSI_TOKENS`, and other codes are dropped. Default `false`. |
| `follow` | `boolean` | `false` | Keeps the end in view as text arrives, for a log that streams. Scrolling up stops it, and scrolling back to the end starts it again. Default `false`. |
| `copy` | `boolean` | `true` | A copy button in the top corner of the code, shown on hover, on keyboard focus and always on a touch screen. It copies the text as it reads, without ANSI codes. Default `true`. |

#### Accessibility

- A `<figure>` holding a `<pre><code>` of code or a log, in the mono type on `muted`, with an optional `<figcaption>`. It grows to `layout-code-max-height` and then scrolls. When its text overflows, the `<pre>` becomes a named, focusable region, so a keyboard can scroll it. A copy button sits in its top corner once it mounts. Other HTML attributes and `ref` go on the `<figure>`.
- Renders a `<figure>`.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { CodeBlock } from '@/components/lede/code-block';

const LOG = '\x1b[2m9:41:02\x1b[0m Building edge-sfo-2\n\x1b[2m9:41:07\x1b[0m \x1b[32m✓\x1b[0m Image pushed\n\x1b[2m9:41:38\x1b[0m \x1b[31m✗ Health check timed out after 30 seconds\x1b[0m';

export function DeployLog() {
  return <CodeBlock title="Deploy log" ansi follow>{LOG}</CodeBlock>;
}
```

#### HTML

With scripts, `window.Lede.CodeBlock` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<figure class="ld-code"><figcaption id="_code-block-R_0_" class="ld-code-title">Deploy log</figcaption><pre class="ld-code-pre"><code><span class="ld-ansi-dim">9:41:02</span> Building edge-sfo-2
<span class="ld-ansi-dim">9:41:07</span> <span class="ld-ansi-green">✓</span> Image pushed
<span class="ld-ansi-dim">9:41:38</span> <span class="ld-ansi-red">✗ Health check timed out after 30 seconds</span></code></pre></figure>
```

### AlertDialog

A modal that asks before an action that needs a second thought, with Cancel and a confirm Button. Focus opens on confirm, or on Cancel for a critical action, and Escape cancels.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `React.ReactNode` |  | The question, such as “Delete edge-sfo-2?”. It names the dialog. |
| `description` | `React.ReactNode` |  | What happens if the person confirms, such as “Its 3 deploy runs go too. You can’t undo this.” It describes the dialog. |
| `confirmLabel` (required) | `string` |  | The confirm button’s label, a verb for what it does, such as “Delete”. |
| `cancelLabel` | `string` |  | The cancel button’s label. Default “Cancel”. |
| `tone` | `ToneSubset<'primary' \| 'critical'>` | `primary` | `'critical'` for an action that destroys something: the confirm button turns critical, and focus opens on Cancel. Default `'primary'`. |
| `onConfirm` (required) | `() => void` |  | Runs when the person confirms, before the dialog closes. |
| `trigger` | `React.ReactElement` |  | The control that opens the dialog, such as a Button. Leave it unset and pass `open` to open it from elsewhere, such as a row action. |
| `open` | `boolean` |  | Whether the dialog is open, for a parent that controls it. |
| `defaultOpen` | `boolean` | `false` | Whether the dialog is open at first. Default `false`. |
| `onOpenChange` | `(open: boolean) => void` |  | Called with the new state when the dialog opens or closes, by a button, Escape or the trigger. |
| `finalFocus` | `React.RefObject<HTMLElement \| null>` |  | Where focus goes when the dialog closes. Default: the trigger, or the control that had focus when it opened. Pass an element when that control is gone, such as a row the action deleted. |
| `className` | `string` |  | Classes for the dialog’s box. |

#### Accessibility

- A modal that asks before an action that needs a second thought: Base UI AlertDialog, a `role="alertdialog"` named by its title and described by its description, with Cancel and a confirm Button. Focus opens on the confirm button, or on Cancel when `tone` is `'critical'`, stays inside while it’s open and returns to where it was. Escape cancels, and a press outside does nothing.
- Renders a `<button>`.
- ARIA it sets: `aria-haspopup`, `aria-expanded`.
- `<button>`: Tab reaches it; Enter and Space press it.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { AlertDialog } from '@/components/lede/alert-dialog';
import { Button } from '@/components/lede/button';

export function DeleteHost({ onDelete }: { onDelete: () => void }) {
  return (
    <AlertDialog
      trigger={<Button tone="critical">Delete edge-sfo-2</Button>}
      title="Delete edge-sfo-2?"
      description="Its 3 deploy runs go too. You can’t undo this."
      confirmLabel="Delete"
      tone="critical"
      onConfirm={onDelete}
    />
  );
}
```

#### HTML

With scripts, `window.Lede.AlertDialog` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<button type="button" tabindex="0" data-base-ui-click-trigger="" id="base-ui-_alert-dialog-R_f_" aria-haspopup="dialog" aria-expanded="false" class="ld-btn ld-btn-gray ld-btn-critical">Delete edge-sfo-2</button>
```

### StatusText

A status word colored by its tone, with a dot, at the size of the text around it, for a ListRow's `value`, a table cell or a sentence.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `React.ReactNode` |  | The status in words, such as "Failed" or "Up to date". The tone only adds color, so the words carry the meaning. |
| `tone` | `StatusTone` | `neutral` | Default `'neutral'`. |
| `dot` | `boolean` | `true` | A dot in the tone's color before the words. Default `true`. |
| `className` | `string` |  |  |

#### Accessibility

- A `<span>` that colors a status word by its tone, with a dot before it. It takes the size of the text around it, so it fits a ListRow's `value` or `subtitle`, a table cell or a sentence.
- Renders a `<section>`, with `<h2>`.
- ARIA it sets: `aria-labelledby`.
- `<a href>`: Tab reaches it; Enter follows it.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { ListGroup, ListRow } from '@/components/lede/list';
import { StatusText } from '@/components/lede/status-text';

export function DeployChecks() {
  return (
    <ListGroup title="Needs attention" summary="2 of 14 hosts">
      <ListRow title="edge-sfo-2" subtitle="Deploy failed at 9:41 AM" value={<StatusText tone="critical">Failed</StatusText>} href="/hosts/edge-sfo-2" />
      <ListRow title="api-iad-1" subtitle="Plan has 3 changes" value={<StatusText tone="caution">Would change</StatusText>} href="/hosts/api-iad-1" />
    </ListGroup>
  );
}
```

#### HTML

With scripts, `window.Lede.StatusText` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<section class="ld-list" aria-labelledby="_status-text-R_0_">
  <header class="ld-list-header">
    <h2 id="_status-text-R_0_" class="ld-list-title">Needs attention</h2>
    <p class="ld-list-summary">2 of 14 hosts</p>
  </header>
  <ul class="ld-list-body">
    <li class="ld-row-wrap">
      <div class="ld-row"><a class="ld-row-primary ld-row-target" href="/hosts/edge-sfo-2"><span class="ld-row-main"><span class="ld-row-title">edge-sfo-2</span><span class="ld-row-subtitle">Deploy failed at 9:41 AM</span></span><span class="ld-row-value"><span class="ld-status ld-status-critical"><span class="ld-status-dot" aria-hidden="true"></span>Failed</span></span></a><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
    </li>
    <li class="ld-row-wrap">
      <div class="ld-row"><a class="ld-row-primary ld-row-target" href="/hosts/api-iad-1"><span class="ld-row-main"><span class="ld-row-title">api-iad-1</span><span class="ld-row-subtitle">Plan has 3 changes</span></span><span class="ld-row-value"><span class="ld-status ld-status-caution"><span class="ld-status-dot" aria-hidden="true"></span>Would change</span></span></a><svg class="ld-row-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>
    </li>
  </ul>
</section>
```

### Disclosure

A `<section>` whose heading opens and closes its body, with a summary that reads while it's closed. Built on Base UI Collapsible.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `React.ReactNode` |  | The level's name. |
| `summary` | `React.ReactNode` |  | The takeaway: enough to decide or act without opening. Every Disclosure should have one. |
| `meta` | `React.ReactNode` |  | A short trailing figure: a count, a total, a status word. |
| `open` | `boolean` |  |  |
| `defaultOpen` | `boolean` |  |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `variant` | `'card' \| 'plain'` | `card` | `'card'` is a card of its own, and `'plain'` is separated by hairlines, for nesting inside a Card. Default `'card'`. |
| `headingLevel` | `2 \| 3 \| 4 \| 5 \| 6` | `3` | Level of the real heading the trigger sits in. Default 3. |
| `children` | `React.ReactNode` |  | The next level down. |

#### Variants and states

Each rendered by the React component with one prop changed,.

##### `variant`

| | HTML |
| --- | --- |
| `variant="plain"` | `<section data-closed="" class="ld-disc ld-disc-plain"><h3 class="ld-disc-heading"><button type="button" tabindex="0" aria-expanded="false" class="ld-disc-head"><span class="ld-disc-text"><span class="ld-disc-title">This week</span><span class="ld-disc-summary">2 decisions need you</span></span><svg class="ld-disc-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></button></h3><div data-closed="" data-starting-style="" hidden="" id="base-ui-_disclosure-31-R_0_" style="--collapsible-panel-height:auto;--collapsible-panel-width:auto" class="ld-disc-panel"><div class="ld-disc-body">The budget review and the launch date.</div></div></section>` |
| `variant="card"` | `<section data-closed="" class="ld-disc"><h3 class="ld-disc-heading"><button type="button" tabindex="0" aria-expanded="false" class="ld-disc-head"><span class="ld-disc-text"><span class="ld-disc-title">This week</span><span class="ld-disc-summary">2 decisions need you</span></span><svg class="ld-disc-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></button></h3><div data-closed="" data-starting-style="" hidden="" id="base-ui-_disclosure-32-R_0_" style="--collapsible-panel-height:auto;--collapsible-panel-width:auto" class="ld-disc-panel"><div class="ld-disc-body">The budget review and the launch date.</div></div></section>` |

##### States

| | HTML |
| --- | --- |
| `open` | `<section data-open="" class="ld-disc"><h3 class="ld-disc-heading"><button type="button" data-panel-open="" tabindex="0" aria-controls="base-ui-_disclosure-33-R_0_" aria-expanded="true" class="ld-disc-head"><span class="ld-disc-text"><span class="ld-disc-title">This week</span><span class="ld-disc-summary">2 decisions need you</span></span><svg class="ld-disc-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></button></h3><div data-open="" id="base-ui-_disclosure-33-R_0_" style="--collapsible-panel-height:auto;--collapsible-panel-width:auto;animation-name:none" class="ld-disc-panel"><div class="ld-disc-body">The budget review and the launch date.</div></div></section>` |

#### Accessibility

- Base UI Collapsible: a `<section>`, a heading holding a `<button aria-expanded>` and a panel kept in the DOM as `hidden="until-found"`, so find-in-page can reveal it. Other HTML attributes and `ref` go on the `<section>`, so an `id` makes the whole level a deep-link target: a link to it scrolls to the level and leaves it closed.
- Renders a `<section>`, with `<h3>`.
- ARIA it sets: `aria-expanded`.
- `<button>`: Tab reaches it; Enter and Space press it.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { Disclosure } from '@/components/lede/disclosure';

export function WeekSummary() {
  return (
    <Disclosure title="This week" summary="2 decisions need you by Thursday" meta="2">
      <p>The budget review and the launch date.</p>
    </Disclosure>
  );
}
```

#### HTML

With scripts, `window.Lede.Disclosure` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<section data-closed="" class="ld-disc">
  <h3 class="ld-disc-heading"><button type="button" tabindex="0" aria-expanded="false" class="ld-disc-head"><span class="ld-disc-text"><span class="ld-disc-title">This week</span><span class="ld-disc-summary">2 decisions need you by Thursday</span></span><span class="ld-disc-meta">2</span><svg class="ld-disc-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></button></h3>
  <div data-closed="" data-starting-style="" hidden="" id="base-ui-_disclosure-R_0_" style="--collapsible-panel-height:auto;--collapsible-panel-width:auto" class="ld-disc-panel">
    <div class="ld-disc-body">
      <p>The budget review and the launch date.</p>
    </div>
  </div>
</section>
```

### GlassBar

GlassBar, a `<nav>` of links between places that marks the current one with `aria-current`, and GlassToolbar, a Base UI Toolbar of actions, both on glass. GlassToolbarButton and GlassToolbarSeparator fill the toolbar.

#### GlassBar props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` (required) | `string` |  | Accessible name of the navigation landmark. |
| `items` (required) | `GlassBarItem[]` |  |  |
| `value` | `string` |  | The current place, marked with `aria-current="page"`. With a router, pass the item for its location, so Back and Forward move the mark too. Without `value` or `defaultValue`, link items mark the one whose `href` is the page's path as it mounts, or none, and button items mark the first. |
| `defaultValue` | `string` |  |  |
| `onValueChange` | `(value: string) => void` |  |  |
| `placement` | `'inline' \| 'top' \| 'bottom'` | `inline` | `'inline'`, or fixed at the top or bottom center of the viewport. Default `'inline'`. |

#### GlassToolbar props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` (required) | `string` |  | Defines a string value that labels the current element. |
| `placement` | `'inline' \| 'top' \| 'bottom'` |  |  |
| `className` | `string` |  |  |

#### Accessibility

- Navigation between places: a `<nav>` and a `<ul>` of real links, or of buttons for client routing, with `aria-current`. HTML attributes and `ref` go on the `<nav>`.
- Actions on the current view: a Base UI Toolbar (`role="toolbar"`, roving arrow-key focus) on glass.
- Renders a `<nav>`.
- Roles: `toolbar`.
- ARIA it sets: `aria-label`, `aria-current`, `aria-orientation`, `aria-disabled`.
- `<button>`: Tab reaches it; Enter and Space press it.
- `<a href>`: Tab reaches it; Enter follows it.
- `<nav>`: a landmark, named by its `aria-label`.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { GlassBar, GlassToolbar, GlassToolbarButton } from '@/components/lede/glass-bar';

export function PhotoChrome({ current, onShare }: { current: string; onShare: () => void }) {
  return (
    <>
      <GlassBar
        aria-label="Sections"
        placement="bottom"
        value={current}
        items={[{ value: 'home', label: 'Home', href: '/' }, { value: 'library', label: 'Library', href: '/library' }]}
      />
      <GlassToolbar aria-label="Photo tools" placement="top">
        <GlassToolbarButton onClick={onShare}>Share</GlassToolbarButton>
      </GlassToolbar>
    </>
  );
}
```

#### HTML

With scripts, `window.Lede.GlassBar` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<nav aria-label="Sections" class="ld-bar ld-glass ld-bar-bottom">
  <ul class="ld-bar-list">
    <li><a class="ld-bar-item" href="/" aria-current="page"><span>Home</span></a></li>
    <li><a class="ld-bar-item" href="/library"><span>Library</span></a></li>
  </ul>
</nav>
<div data-orientation="horizontal" aria-orientation="horizontal" role="toolbar" aria-label="Photo tools" class="ld-bar ld-bar-tools ld-glass ld-bar-top"><button type="button" data-orientation="horizontal" data-focusable="" aria-disabled="false" tabindex="-1" class="ld-bar-tool">Share</button></div>
```

### Checkbox

A native `<input type="checkbox">` that is its own hit target, sized by density, with an `indeterminate` state.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `indeterminate` | `boolean` | `false` | Mixed state, such as "some rows on this page". Default `false`. Set as a DOM property, since HTML has no attribute for it. |
| `ref` | `React.Ref<HTMLInputElement>` |  |  |
| `className` | `string` |  | On the wrapper `<span>`. |
| `style` | `React.CSSProperties` |  | On the wrapper `<span>`. |
| `hidden` | `boolean` |  | On the wrapper `<span>`, so the drawn box hides with the input. |

#### Variants and states

Each rendered by the React component with one prop changed,.

##### States

| | HTML |
| --- | --- |
| `checked` | `<span class="ld-checkbox"><input type="checkbox" class="ld-checkbox-input" aria-label="Email me a summary" checked=""/><span class="ld-checkbox-box" aria-hidden="true"></span></span>` |
| `indeterminate` | `<span class="ld-checkbox"><input type="checkbox" class="ld-checkbox-input" aria-label="Email me a summary"/><span class="ld-checkbox-box" aria-hidden="true"></span></span>` |
| `disabled` | `<span class="ld-checkbox"><input type="checkbox" class="ld-checkbox-input" aria-label="Email me a summary" disabled=""/><span class="ld-checkbox-box" aria-hidden="true"></span></span>` |

#### Accessibility

- A native `<input type="checkbox">`: keyboard, form and screen-reader behavior come from the browser, and the click event keeps its modifier keys (Shift for ranges). The input itself is the hit target, sized by `--ld-check-hit` (default `--ld-table-hit`, from the density tokens), and the visible box is drawn beside it. Name it with a visible `<label>` or `aria-label`. `className`, `style` and `hidden` go on the wrapper `<span>` that holds the drawn box, so `hidden` hides the whole checkbox. Every other attribute and `ref` go on the input: `id` for a `<label htmlFor>`, the form and ARIA attributes and `data-*`. With `aria-disabled`, it looks disabled, keeps focus and ignores clicks and Space: neither `onClick` nor `onChange` runs. Unlike `disabled`, it still submits with its form.
- Renders a `<span>`.
- Checkbox: Space toggles it; `indeterminate` is read as mixed.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { Checkbox } from '@/components/lede/checkbox';

export function SummaryOptions() {
  return (
    <fieldset>
      <legend>Weekly summary</legend>
      <label className="ld-checkbox-field"><Checkbox name="email" defaultChecked /><span className="ld-checkbox-label">Email me a summary</span></label>
      <label className="ld-checkbox-field"><Checkbox name="archived" /><span className="ld-checkbox-label">Include archived items</span></label>
    </fieldset>
  );
}
```

#### HTML

With scripts, `window.Lede.Checkbox` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<fieldset>
  <legend>Weekly summary</legend><label class="ld-checkbox-field"><span class="ld-checkbox"><input type="checkbox" class="ld-checkbox-input" name="email" checked=""/><span class="ld-checkbox-box" aria-hidden="true"></span></span><span class="ld-checkbox-label">Email me a summary</span></label><label class="ld-checkbox-field"><span class="ld-checkbox"><input type="checkbox" class="ld-checkbox-input" name="archived"/><span class="ld-checkbox-box" aria-hidden="true"></span></span><span class="ld-checkbox-label">Include archived items</span></label>
</fieldset>
```

### Table

The Table parts for a real `<table>`, with a sticky header and an optional sticky first column. A table wider than its box becomes a named scroll region, and a captioned one can collapse to its caption, with Root holding the open state unless you control it.



#### Accessibility

- Renders a `<div>`.
- `<table>`: header cells are `<th>`, so each cell is read with its column.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import { Table } from '@/components/lede/table';

export function QuarterTotals({ rows }: { rows: Array<{ quarter: string; amount: string }> }) {
  return (
    <Table.Root caption="Quarter totals">
      <Table.Head>
        <Table.Row>
          <Table.HeaderCell>Quarter</Table.HeaderCell>
          <Table.HeaderCell align="end">Amount</Table.HeaderCell>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        {rows.map((r) => (
          <Table.Row key={r.quarter}>
            <Table.RowHeader>{r.quarter}</Table.RowHeader>
            <Table.Cell align="end">{r.amount}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
}
```

#### HTML

With scripts, `window.Lede.Table` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div class="ld-table-scroll">
  <table class="ld-table">
    <caption id="_table-R_0_" class="ld-table-caption">Quarter totals</caption>
    <thead class="ld-table-head">
      <tr class="ld-table-row">
        <th scope="col" class="ld-table-th">Quarter</th>
        <th scope="col" class="ld-table-th ld-table-end">Amount</th>
      </tr>
    </thead>
    <tbody class="ld-table-body">
      <tr class="ld-table-row">
        <th scope="row" class="ld-table-rowheader">Q1</th>
        <td class="ld-table-td ld-table-end">$12,400</td>
      </tr>
      <tr class="ld-table-row">
        <th scope="row" class="ld-table-rowheader">Q2</th>
        <td class="ld-table-td ld-table-end">$15,050</td>
      </tr>
      <tr class="ld-table-row">
        <th scope="row" class="ld-table-rowheader">Q3</th>
        <td class="ld-table-td ld-table-end">$13,920</td>
      </tr>
    </tbody>
  </table>
</div>
```

## Generated UI

### SpecView

SpecView draws a json-render spec with Lede, so a model’s reply can be a screen. `catalog` lists the components a model may use and goes into its prompt, `registry` draws each one and `check` finds the props and bindings a spec gets wrong.

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `spec` (required) | `Spec \| null` |  | The spec so far, such as `specFromParts(message.parts)` while a reply streams. |
| `streaming` | `boolean` |  | True while the spec streams: elements still on their way draw nothing until they arrive. |
| `headingLevel` | `2 \| 3` | `2` | The level of the spec's title. Default 2, under a page's h1; a chat message's author heading makes it 3. |
| `handlers` | `SpecHandlers` |  | Called when the spec runs a catalog action. Read through a ref, so each call reaches the latest, and an inline object is fine. One that returns a promise holds the actions after it until it settles. An action whose params read a field that fails its check doesn't run, so its handler isn't called. |
| `fallback` | `ComponentRenderer` |  | Drawn for an element whose type the registry doesn't have, such as one from a newer catalog. Without it, that element draws nothing and json-render logs a warning. |
| `onStateChange` | `(state: State) => void` |  | Called with the screen's whole state after each change, such as for a chat to send what the person entered. |
| `onActionHeld` | `(held: HeldAction) => void` |  | Called when an action doesn't run because fields it reads fail their checks, with the action and each field's name and the error it shows. Read through a ref, so an inline function is fine. |

#### Accessibility

- The screen a spec describes, drawn with Lede. It draws once the spec's root element arrives, and state that arrives after it, as a model streams it, fills in what's drawn: a list drawn with repeat gains a row per item. The person can use the screen while the rest streams in.
- Renders a `<div>`, with `<h2>` and `<h3>`.
- Roles: `switch`.
- ARIA it sets: `aria-labelledby`, `aria-checked`, `aria-label`.
- `role="switch"`: Space toggles it, and its state is read as on or off.

#### React sample

The smallest working use, from the docs site. With `lede.js`, it runs once its imports read from `window.React` and `window.Lede`.

```tsx
import type { Spec } from '@json-render/core';
import { SpecView } from '@/components/lede/json-render/spec-view';

// A spec, such as a model's reply, drawn with Lede. Its switches are bound to the spec's own state.
const spec: Spec = {
  root: 'screen',
  state: { alerts: { push: true } },
  elements: {
    screen: { type: 'Screen', props: {}, children: ['header', 'delivery'] },
    header: { type: 'PageHeader', props: { title: 'Notifications', summary: 'Choose where alerts reach you.' }, children: [] },
    delivery: { type: 'ListGroup', props: { title: 'Delivery' }, children: ['push'] },
    push: { type: 'ListRow', props: { title: 'Push alerts', checked: { $bindState: '/alerts/push' } }, children: [] },
  },
};

export function Notifications() {
  return <SpecView spec={spec} />;
}
```

#### HTML

With scripts, `window.Lede.SpecView` is this component. Without them, copy the markup the sample renders as it is: its classes, elements and ARIA attributes are what the component writes. Interactive parts (a switch's toggle, a disclosure opening) need the component; in plain HTML they show their initial state.

```html
<div>
  <div class="ld-flow ld-flow-stack">
    <header class="ld-page-header">
      <div class="ld-page-header-row">
        <div class="ld-page-header-text">
          <h2 tabindex="-1" class="text-large-title ld-page-title">Notifications</h2>
          <p class="ld-page-summary">Choose where alerts reach you.</p>
        </div>
      </div>
    </header>
    <section class="ld-list" aria-labelledby="_json-render-R_9_">
      <header class="ld-list-header">
        <h3 id="_json-render-R_9_" class="ld-list-title">Delivery</h3>
      </header>
      <ul class="ld-list-body">
        <li class="ld-row-wrap" data-row-id="push">
          <div class="ld-row"><span class="ld-row-primary"><span class="ld-row-main"><span class="ld-row-title">Push alerts</span></span></span><span class="ld-row-trailing"><span class="ld-switch"><span data-checked="" role="switch" tabindex="0" id="base-ui-_json-render-R_qup_" aria-checked="true" aria-label="Push alerts" class="ld-switch-track"><span data-checked="" class="ld-switch-knob"></span></span><input id="base-ui-_json-render-R_qupH1_" style="clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0;padding:0;width:1px;height:1px;margin:0;position:fixed;top:0;left:0" tabindex="-1" type="checkbox" aria-hidden="true" checked=""/></span></span></div>
        </li>
      </ul>
    </section>
  </div>
</div>
```
