# Lede in a Next.js app

An App Router app with a page rendered on the server and one that runs in the browser. It shows what differs from a
Vite app: `ThemeScript` in `app/layout.tsx`, and the link adapter in `components/router-link.tsx`.

`npm run lede` copies Lede's files to where `npx shadcn add` puts them, from this repo's source, so the app follows
`develop`. In your own app, run the CLI, as the main README says.

```bash
npm ci
npm run build
npm test        # first run: npx playwright install chromium
```

The tests check that the server's HTML holds the page without scripts, that a light, dark or high contrast system gets
its theme before React starts, that links go through Next's router, and that neither page logs an error or a warning.
