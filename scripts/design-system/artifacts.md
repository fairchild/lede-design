---
type: Guide
title: Claude artifacts
description: The short guide to Lede in a Claude artifact or a plain HTML page. A page to start from, nine custom elements for everyday controls, the markup for the rest and the rules.
resource: https://lede.cloudcompute.com/integrations#html
lede_version: {{VERSION}}
---

# Lede in a Claude artifact

Two files, and no build step or React: `lede.css` ({{SIZE_CSS}}) styles the page, and `lede-elements.js`
({{SIZE_ELEMENTS}}) adds custom elements such as `<ld-switch>` that work as they are. Both load from jsDelivr, which a
Claude artifact allows. The elements are experimental, so keep the version pinned.

## Start from this page

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Notifications</title>
  <link rel="stylesheet" href="{{CDN}}/lede.css">
  <script src="{{CDN}}/lede-elements.js" defer></script>
</head>
<body>
  <ld-page heading="Notifications" summary="Push is on for 2 devices">
    <ld-list heading="Devices" summary="1 needs you" empty="No devices yet">
      <ld-row heading="Phone" subtitle="Seen today" value="On" href="#phone"></ld-row>
      <ld-row heading="Work laptop" subtitle="Signed out on Monday" href="#laptop">
        <span slot="value" class="ld-status ld-status-caution"><span class="ld-status-dot" aria-hidden="true"></span>Sign in</span>
      </ld-row>
      <ld-row heading="Play a sound"><ld-switch name="sound" checked></ld-switch></ld-row>
      <ld-row heading="Old tablet" subtitle="Last seen in March">
        <ld-menu>
          <button>Rename</button>
          <button data-tone="critical" id="remove">Remove</button>
        </ld-menu>
      </ld-row>
    </ld-list>

    <ld-disclosure id="quiet" heading="Quiet hours" summary="Off">
      <ld-switch label="Silence at night" name="quiet"></ld-switch>
    </ld-disclosure>

    <ld-segmented label="Digest" name="digest" options="Daily, Weekly, Never" value="Weekly"></ld-segmented>

    <ld-text-field label="Send the digest to" type="email" name="email" hint="One address"></ld-text-field>

    <ld-alert-dialog trigger="Turn off all notifications" tone="critical" heading="Turn off all notifications?"
      description="Both devices go quiet until you turn them on again." confirm="Turn off"></ld-alert-dialog>
    <p id="log" role="status"></p>
  </ld-page>

  <script type="module">
    const quiet = document.getElementById('quiet');
    quiet.addEventListener('change', (event) => {
      quiet.setAttribute('summary', event.target.checked ? 'On, 10 PM to 7 AM' : 'Off');
    });
    document.getElementById('remove').addEventListener('click', (event) => {
      event.target.closest('ld-row').remove();
    });
    document.querySelector('ld-alert-dialog').addEventListener('confirm', () => {
      document.getElementById('log').textContent = 'All notifications are off.';
    });
  </script>
</body>
</html>
```

`<ld-page>` follows the reader's light, dark and contrast settings, and the theme button of the page an artifact opens
in. Write your own script as `type="module"`, so it runs once the elements are there.

## The elements

Each takes text as attributes and updates when one changes. Escape text you put in an attribute, as in any HTML. Write
both tags, since `<ld-row />` doesn't close itself.

| Element | Attributes | Inside it |
| --- | --- | --- |
| `<ld-page>` | `heading`, `summary`, `width`: `flow` (default), `narrow` or `full` | The page's sections. It is the page's `<main>` and `<h1>`, so use one. |
| `<ld-list>` | `heading`, `summary`, `footer`, `empty`, `level` (2) | `<ld-row>`s. `empty` shows when there are none. |
| `<ld-row>` | `heading`, `subtitle`, `value`, `href`, `current` | One trailing control. `slot="leading"` is an icon and `slot="value"` a status. With `href` the whole row is a link, which can have an `<ld-menu>` beside it. |
| `<ld-menu>` | `label` (default: "More actions for" and the row's heading) | A `<button>` for each action. `data-tone="critical"` marks one that destroys something. |
| `<ld-switch>` | `label`, `name`, `value`, `checked`, `disabled` | Nothing. In a row, leave `label` out and it takes the row's heading. |
| `<ld-segmented>` | `label`, `options` (`"Day, Week"`), `value`, `name`, `size="sm"`, `block`, `disabled` | Nothing. |
| `<ld-disclosure>` | `heading`, `summary`, `meta`, `open`, `level` (3), `variant="plain"` | What it opens to. |
| `<ld-alert-dialog>` | `heading`, `description`, `confirm`, `cancel`, `tone="critical"`, `trigger` | Nothing. `trigger` is its button's text. Without one, call `show()`. |
| `<ld-text-field>` | `label`, `hint`, `error`, `rows`, `size="lg"` and any `<input>` attribute | Nothing. `rows` makes it a text area. |

| To | Do |
| --- | --- |
| Hear a change | Listen for `change` or `input`, which bubble from the native control. `event.target` is that control, with its `name`, `value` and `checked`. |
| Read or set a value | `ldSwitch.checked`, `ldSegmented.value`, `ldTextField.value`, `ldDisclosure.open`. Setting one fires no event. |
| Hear an answer | `confirm` on `<ld-alert-dialog>`, and `openchange` on `<ld-disclosure>` with `event.detail.open`. |
| Submit a form | Put the elements in a `<form>`. Their controls are native, so `new FormData(form)`, `required` and reset work. |
| Give options their own values | `ldSegmented.options = [{ value: '7d', label: '7 days' }]` |
| Add or remove a row | `list.append(row)`, `list.prepend(row)` or `otherRow.before(row)` with a new `<ld-row>`, or `row.remove()`. Copy a row from a `<template>`: a copy of one on the page holds what it drew. When the removed one held focus, a neighbor takes it. |

## Plain markup for the rest

```html
<button type="button" class="ld-btn ld-btn-filled">Save</button>
<button type="button" class="ld-btn ld-btn-gray">Preview</button>
<a class="ld-btn ld-btn-plain" href="#help">Learn more</a>

<p class="ld-status ld-status-positive"><span class="ld-status-dot" aria-hidden="true"></span>Healthy</p>

<article class="ld-summary-card">
  <h2 class="ld-summary-title">Decisions</h2>
  <p class="ld-summary-figure">3</p>
  <p class="ld-summary-text">All due by Thursday.</p>
</article>

<div class="ld-card ld-card-pad-md">Anything else</div>
```

A status is `ld-status-neutral`, `-positive`, `-caution` or `-critical`, always with a word. Tables, code blocks,
search, the app shell and the other components have their markup in
[html.md]({{CDN}}/html.md) ({{SIZE_HTML}}), under `### <Name>`. Search it for the one you need.

A DataTable, a chat, a command palette or a whole flow needs React: load `react.js`, `react-dom.js` and `lede.js`, as
html.md shows, and build that page from the components, without the elements.

## Rules

- **Takeaway first.** Each `summary` says what its section means, such as "2 of 14 hosts failed". Detail goes in a
  disclosure.
- **One filled button per view.** A button starts with a verb and names the outcome.
- **Tokens for anything of your own.** `var(--space-4)`, `var(--primary)`, `var(--muted-foreground)`, `var(--card)`,
  `var(--border)`, `var(--radius-md)`. No colors or sizes of your own, and no `prefers-color-scheme` rules.
- **Type by class.** `text-title-2`, `text-title-3`, `text-body`, `text-footnote`.
- **Color never stands alone.** A state has a word beside it.
- **Names differ.** Two controls in one section never share a label.
- **Sentence case and US English.** An error says how to fix it.

For another look, add `lede-<look>.css` after `lede.css` and `data-look="<look>"` on `<html>`: {{LOOKS}}. For another
accent, set `style="--primary: var(--preset-teal)"` on `<ld-page>`: blue, indigo, teal, green, orange, pink or graphite.
