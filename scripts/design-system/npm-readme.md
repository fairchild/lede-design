# lede-design

[Lede](https://lede.cloudcompute.com/) {{VERSION}} with no build step, for a plain HTML page or a Claude artifact. Lede
is a design system: every screen, section and row leads with its takeaway, and detail opens on request.

This package holds one stylesheet with every token, component and block, and one script with every component as
`window.Lede`. A React app installs Lede from its shadcn registry instead, as
[the docs](https://lede.cloudcompute.com/) say.

## Use it

Link the stylesheet from a CDN, wrap the page in `ld-theme` and copy each component's markup from
[`html.md`]({{CDN}}/html.md):

```html
<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="{{CDN}}/lede.css">
</head>
<body style="margin:0">
  <div class="ld-theme" data-surface="grouped">
    <!-- Lede's markup, copied from html.md -->
  </div>
</body>
</html>
```

`data-theme` takes `light`, `dark`, `light-hc` or `dark-hc`. Claude artifacts may load files from `cdn.jsdelivr.net`,
so these links work there as they are.

## Files

- `html.md`: the guide. A page to start from, the themes, Lede's rules, and every component's props and markup.
- `lede.css`: every token in four themes, every component and block.
- {{LOOKS}}: a look each, loaded after `lede.css` with `data-look` beside `data-theme`.
- `react.js`, `react-dom.js` and `lede.js`: React 19 and every component as `window.Lede`, for a control that has to
  work. Load them in that order.
- `lede-copy.js`: a copy button on each CodeBlock's markup, with no React. `lede.js` adds them too.

The same files are at `{{BASE}}/`. MIT licensed; React's files carry Meta's MIT notice.
