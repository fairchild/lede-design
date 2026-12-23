# lede-design

[Lede](https://lede.cloudcompute.com/) {{VERSION}} with no build step, for a plain HTML page or a Claude artifact. Lede
is a design system: every screen, section and row leads with its takeaway, and detail opens on request.

This package holds one stylesheet with every token, component and block, a small script with everyday controls as
custom elements, and a larger one with every component as `window.Lede`. A React app installs Lede from its shadcn registry instead, as
[the docs](https://lede.cloudcompute.com/) say.

## Use it

Link the stylesheet and the elements from a CDN. [`artifacts.md`]({{CDN}}/artifacts.md) shows each element, and
[`html.md`]({{CDN}}/html.md) has the markup of every other component:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Alerts</title>
  <link rel="stylesheet" href="{{CDN}}/lede.css">
  <script src="{{CDN}}/lede-elements.js" defer></script>
</head>
<body>
  <ld-page heading="Alerts" summary="Push on, email off">
    <ld-list heading="Channels">
      <ld-row heading="Push"><ld-switch name="push" checked></ld-switch></ld-row>
      <ld-row heading="Email"><ld-switch name="email"></ld-switch></ld-row>
    </ld-list>
  </ld-page>
</body>
</html>
```

The page follows the reader's light, dark and contrast settings. Claude artifacts may load files from `cdn.jsdelivr.net`,
so these links work there as they are.

## Files

- `artifacts.md`: the short guide. A page to start from, the elements, and the rules. Read it first.
- `html.md`: the full guide. A page to start from, the themes, Lede's rules, and every component's props and markup.
- `lede.css`: every token in four themes, every component and block.
- {{LOOKS}}: a look each, loaded after `lede.css` with `data-look` beside `data-theme`.
- `lede-elements.js`: everyday controls as custom elements, such as `<ld-switch>`, with no React. Experimental.
- `react.js`, `react-dom.js` and `lede.js`: React 19 and every component as `window.Lede`, for a DataTable, a chat
  or a flow. Load them in that order.
- `lede-copy.js`: a copy button on each CodeBlock's markup, with no React. `lede.js` adds them too.

The same files are at `{{BASE}}/`. MIT licensed; React's files carry Meta's MIT notice.
