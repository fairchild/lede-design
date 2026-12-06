# Brand assets

Lede's icon pack. `npm run brand` (`scripts/build-brand.mjs`) writes every file here from `primary` and
`primary-foreground` in `tokens/tokens.json`, so don't edit them by hand: change the script or the tokens, run it and
commit what it writes.

## The mark, Headline

A heavy line over two light ones on a `primary` tile, drawn on a 16px grid so it stays sharp at 16px.
`src/brand-mark.tsx` draws the same shape in the site's header.

| File | What it is |
| --- | --- |
| `lede/mark.svg` | The mark that follows the viewer's theme and contrast setting, the same file as `public/favicon.svg` |
| `lede/mark-light.svg`, `lede/mark-dark.svg` | The mark in one theme's colors, with rounded corners |
| `lede/mark-square.svg` | The light mark with square corners, for a service that rounds or masks the image itself |
| `lede/png/mark-{light,dark}-{32,64,128,256,512,1024}.png` | The rounded marks as PNGs, on a transparent background |
| `lede/png/mark-square-1024.png` | The square mark as a PNG, for an avatar (GitHub, npm) |

## The release app, Tag

The icon of the GitHub App that merges, tags, deploys and publishes releases (`docs/releasing.md`). It's the mark's
tile cut as a version tag, on a pale tile (`#e6f0fd`) that reads on GitHub's light and dark themes. Its corners are
square because GitHub rounds an app's logo itself.

| File | What it is |
| --- | --- |
| `release-app/lede-release.svg` | The icon's source |
| `release-app/png/lede-release-{256,512,1024}.png` | The icon as PNGs. Upload the 1024 one in the app's settings, under *Display information* |

To match the badge to the icon there, set the badge's background color to `#e6f0fd`.

## Elsewhere

The same script writes the files the site and the README use, where they have to be:

- `public/favicon.svg`, `public/favicon.ico` (16, 32 and 48px) and `public/apple-touch-icon.png` (180px), which
  `index.html` links
- `public/og.png`, the social card (1200 × 630)
- `.github/assets/mark-light.png` and `mark-dark.png`, the README's mark
