---
type: Guide
title: HTML pages and artifacts
description: Lede with no build step, for a plain HTML page or a Claude artifact. The files, a page to start from, the themes, the rules and every component's props and markup.
resource: https://lede.cloudcompute.com/integrations#html
lede_version: {{VERSION}}
---

# Lede in an HTML page or artifact

Lede {{VERSION}} as plain files a page links: one stylesheet with every token, component and block, and one script
with the live components. A page needs no build step, no npm and no Tailwind. A React app installs from the registry
instead, as https://lede.cloudcompute.com/overview.md says.

Every file is at `{{CDN}}/<file>`, from the npm package `lede-design` on jsDelivr, and at `{{BASE}}/<file>` on
Lede's site. A release's files never change.

| File | Size | What it is |
| --- | --- | --- |
| `lede.css` | {{SIZE_CSS}} | Every token in four themes, every component and block. Enough for a page on its own. |
| {{LOOK_FILES}} | | A look: {{LOOKS}}. Load one after `lede.css` and set `data-look` beside `data-theme`. |
| `react.js`, `react-dom.js` | {{SIZE_REACT}} | React {{REACT_VERSION}}'s production builds, assigning `window.React` and `window.ReactDOM`. |
| `lede.js` | {{SIZE_JS}} | Every component, block and flow as `window.Lede`, on that React. |
| `lede-elements.js` | {{SIZE_ELEMENTS}} | Everyday controls as custom elements, such as `<ld-switch>`, with no React. |
| `lede-copy.js` | {{SIZE_COPY}} | Copy buttons on CodeBlock markup, with no React. `lede.js` does the same. |
| `artifacts.md` | {{SIZE_ARTIFACTS}} | The short guide to a page made of those elements. |
| `html.md` | | This file: how to build a page, the rules, and each component's markup. |

Start with `artifacts.md`, which is enough for most pages: `lede.css`, and `lede-elements.js` for switches, lists,
disclosures, dialogs and fields that work. Come here for a component it doesn't cover: its markup alone needs only
`lede.css`. Add the three React scripts when the page needs one of these components live, such as a DataTable, a chat or
a flow with its screens.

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
  <link rel="stylesheet" href="{{CDN}}/lede.css">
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

For a switch, a list, a disclosure, a dialog or a field, `lede-elements.js` does it with less, as `artifacts.md` shows.
For any other component, load the scripts in this order, after the stylesheet, and mount inside the `ld-theme` element:

```html
<div class="ld-theme" data-surface="grouped"><div id="app"></div></div>
<script src="{{CDN}}/react.js"></script>
<script src="{{CDN}}/react-dom.js"></script>
<script src="{{CDN}}/lede.js"></script>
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
<script src="{{CDN}}/lede-copy.js"></script>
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

{{RULES}}

{{FOUNDATIONS}}

## Flows, blocks and components

Each one below has its props, its variants and states with their HTML, what a keyboard and a screen reader meet,
a React sample, and the markup that sample renders. Reach for a flow first: a flow is a whole screen built from the
blocks and components. Then a layout block (AppShell, WorkbenchShell) and the blocks inside it, then components.

The markup is what each component renders before its script runs. A control that changes, such as a Switch, a
SegmentedControl or a Disclosure, works and is named for a screen reader only once it's mounted from `lede.js`; its
markup alone shows how it looks. `lede-elements.js` has a working element for each of those three. Each component's ids start with its name, so markup from several components can share
a page. To use one component's markup twice, change the second copy's ids and the attributes that point to them, such
as `aria-labelledby` and `for`.

{{CONTENTS}}

{{CARDS}}
