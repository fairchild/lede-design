# Contributing to Lede

Issues are the best way to help: bug reports and feature requests both. Pull requests are welcome too; for anything
beyond a small fix, open an issue first so we agree on the change before you build it.

**A bug report** says how to make it happen: the steps, what you expected and what happened. Include the Lede version,
the browser and the theme, and attach a screenshot, a recording or a console log when you have one. A bug that
reproduces gets fixed first.

**A feature request** describes what you're building and where Lede falls short. For a new component or a change to a
token, name the existing pattern you tried: Lede adds a pattern only when no existing one fits.

Report a security issue privately, as [SECURITY.md](SECURITY.md) describes.

The rest of this file is how Lede is built and checked, for a pull request, a fork or a failing test that
shows what you found. A test that fails makes the clearest bug report.

## Set up

```bash
npm install
npx playwright install chromium
npm run dev
```

The docs site and the Daybook demo app run at http://localhost:5173.

## Before you open a pull request

```bash
npm run build
npm test
```

`npm test` runs Playwright and axe on every route, in all four themes on desktop and in `light` and `dark-hc` on a
phone, so run the build first. Use [conventional commits](https://www.conventionalcommits.org) (`feat:`, `fix:`,
`chore:`).

In [CHANGELOG.md](CHANGELOG.md), add your lines under `## Unreleased` at the top, and create it if it isn't there. A
release renames it to the version. A breaking change or a rename says what a consumer has to change, and a released
section stays as it shipped, because it's the record of what that version did.

A change that a project has to answer in its own code, such as a renamed prop or token, also gets a line under
`### Upgrading` in the same section, worded as what to do. `npx lede-design@<version> upgrade` prints those lines to
everyone who moves past that release.

[docs/releasing.md](docs/releasing.md) covers a release: the release pull request, the tag and how to check it's
live.

A new or changed test or gate is shown failing once. Break the code it guards (a mutant), watch the check fail, put the
code back and name the mutant in the pull request. A check seen only passing can pass whatever the code does.

Reflow and text-size results come from Linux fonts, in CI or in the Playwright container. A page that fits with macOS
fonts can scroll sideways in CI, and the container, with DejaVu Sans, reproduces CI's reflow failures. To run the
browser in the container against your own checkout, match the image tag to `@playwright/test` in `package-lock.json`:

```bash
docker run -d --rm --init --name pw-linux -p 3000:3000 mcr.microsoft.com/playwright:v1.64.1-noble \
  sh -c "apt-get update -qq && apt-get install -y -qq fonts-dejavu-core && npx -y playwright@1.64.1 run-server --port 3000 --host 0.0.0.0"
# Wait until `docker logs pw-linux` prints "Listening", then:
PW_TEST_CONNECT_WS_ENDPOINT=ws://127.0.0.1:3000/ PW_TEST_CONNECT_EXPOSE_NETWORK='<loopback>' npx playwright test tests/reflow.spec.ts
docker stop pw-linux
```

## Preview a pull request

`scripts/preview-pr.sh` puts a pull request's docs site and its three example apps on a public URL before it merges.
It builds the head of an open pull request from a branch of this repo in a new worktree under `~/.worktrees/lede/`,
uploads it as the Worker Preview `pr-<N>` and removes the worktree when it exits:

```bash
scripts/preview-pr.sh 84 --comment
```

The URL is `https://pr-<N>-lede-design.<subdomain>.workers.dev`, with the example apps under `/examples/<app>/`. They
answer from the scripted mock transport. `--comment` posts the URL on the pull request and edits your same comment on
later runs. `--dry-run` builds everything and prints the upload command without running it.

The preview runs the pull request's `worker/` and site with the settings and bindings of `wrangler.jsonc` on `main`.
The script passes that file to wrangler with `--config` from a directory of its own, so a `wrangler.json`, a config
redirect or a `.env` in the pull request has no effect. A config that names an `account_id` stops the run.

Previews bind the production R2 bucket, `lede-design`, with read and write access. The Worker on `main` only reads it,
and this access is accepted so previews show real releases, `r/next/` and media. A pull request whose `worker/` change
writes to or deletes from the bucket gets reviewed before anyone previews it.

The script reads `CLOUDFLARE_API_TOKEN`, or `CF_API_TOKEN`, and uses your `wrangler login` when neither is set. It
prints which. It stops when a global API key (`CLOUDFLARE_API_KEY` or `CF_API_KEY`) is set, since wrangler prefers that
key to a token. The build runs with every `CLOUDFLARE_`, `CF_` and `WRANGLER_` variable cleared. A token needs Workers
Scripts: Edit on the irons in the fire account. If the script reports that it can't see that account, add Account
Settings: Read, which `wrangler whoami` needs to list it. The script refuses any other account, for the upload and for
`--delete`.

When the pull request closes, delete its preview:

```bash
scripts/preview-pr.sh 84 --delete
```

## Preview develop

Each push to `develop` deploys it to the preview site, so the next release can be read before it ships.
`.github/workflows/deploy-preview.yml` builds the site and deploys `wrangler.jsonc`'s Worker under the name
`lede-design-preview`, on the custom domain that the repo variable `PREVIEW_HOST` names. The production Worker and its
versions stay as they were, and the preview reads the same R2 bucket, so it shows the published releases, `r/next/`
and media. Its canonical links and the addresses in its Markdown name lede.cloudcompute.com, as every copy of the site
does, because that's where Lede is installed from.

Without `PREVIEW_HOST` the job doesn't run. To set it up, once, as a repo admin:

1. In *Settings → Environments → cloudflare → Deployment branches and tags*, add `develop` beside `main` and `v*`.
2. Give the `cloudflare` environment's `CLOUDFLARE_API_TOKEN` *Zone → Workers Routes: Edit* on the host's zone, which
   attaching a custom domain needs, beside the *Workers Scripts: Edit* it has.
3. Set the host, then push to `develop`. Once the workflow is on `main`, running *Deploy develop to the preview site*
   from the Actions tab with `develop` as its branch deploys it again without a push:

   ```bash
   gh variable set PREVIEW_HOST --repo fairchild/lede-design --body lede-preview.cloudcompute.com
   ```

To move the preview, change the variable. The old host stays attached to the Worker until it's removed under the
Worker's *Settings → Domains & Routes* in Cloudflare.

## How the code is organized

Lede has five layers, and dependencies only point down:

1. `tokens/tokens.json` is the single source for color in four themes, type, weight, spacing, radius, stroke, shadow,
   blur, size, layout, opacity, motion, layers and breakpoints. `npm run tokens` writes `src/styles/lede.tokens.css`
   and `registry/lede/lede.tokens.css`, which are generated and git-ignored.
2. `registry/lede/*.tsx` holds the components, styled by `lede.components.css`.
3. `registry/lede/blocks/*.tsx` holds the blocks, page layouts among them, styled by `lede.blocks.css`.
   `registry/lede/json-render/` sits here too: a json-render catalog and registry over the components, with no CSS of
   its own.
4. `registry/lede/flows/*.tsx` holds the hero flows. A flow takes data, hrefs and callbacks, and it fetches nothing and
   imports no router.
5. `src/` is the docs site and Daybook, the demo app, which wire the flows to React Router and sample data.

`elements/` sits beside the components. It holds the custom elements a page with no build step uses, such as
`<ld-switch>`, which render the components' own markup on native controls with no React. `scripts/build-web.mjs` builds
them into `lede-elements.js` and adds their CSS to the end of `lede.css`; the site and the registry don't load them. A
change to a component's markup or CSS changes its element in the same pull request, and `tests/lede-elements.spec.ts`
fails when the two look or read differently.

`integrations/` sits outside the layers. It holds self-contained apps that show Lede beside another project. They read
`registry/`, and no layer imports them. `benchmarks/` sits outside them too: `benchmarks/docs-agent/` measures an agent
building with Lede from the built docs alone. Run it before and after a change meant to help agents, and put its rows
in the pull request.

Lede's design system on claude.ai, which Claude reads to build with Lede in a chat, a canvas or a deck, is generated
from this repo too. `npm run design-system` writes it to `dist-design-system/project/` (git-ignored): `tokens.json` in
the shape the design system page reads, `components/bundle.css` with every token, component and block style, and a card
for each registry item with a sample in `src/pages/docs/samples/`, rendered to static HTML by React's server renderer.
`scripts/design-system-bundle.mjs` builds `components/bundle.js`, every registry export as `window.Lede`, and React and
ReactDOM into `components/lib/`, because Lede needs React 19 and the page loads React 18 unless the system carries its
own. Each preview compiles its sample against those globals and mounts it over the static markup, which stays if the
bundle doesn't load. A sample can import only from `react` and `@/components/lede/…`, and only names the registry's
`index.ts` barrels export, and a preview fetches nothing: a sample that fetches gets a stand-in in the generator's
`PRELUDE`. `scripts/design-system-api.mjs` reads each component's props and doc comments with the TypeScript compiler
for the card's props table, and the card renders every value of each prop that takes a set of strings. Its accessibility
section names the native behavior of what the markup holds. A prop's doc comment is the description an agent reads, so
write its default as "Default `x`". The README and the cover are `scripts/design-system/README.md` and `cover.html`.
Each claude.ai account publishes its own design system, so the build takes the artifact it's for: `--url <link>`, which
defaults to the maintainers' own. After a release, save the live `project/design-system.json` from the artifact, run
`npm run design-system -- --index <that file>` so the page's own keys survive, run `npm run design-system:check`, which
loads every preview as the page does, and publish every file under `dist-design-system/project/` to the artifact from
Claude Code. [docs/claude-design-system.md](docs/claude-design-system.md) says why and walks through it for anyone
publishing their own.

The docs site also builds as Markdown, for coding agents and other readers without JavaScript. A Vite plugin,
`scripts/llms/`, renders each docs page in Node to `<route>.md` (`/` is `/overview.md`), writes a reference page for
each registry item to `/reference/<item>.md` from the props and declarations `scripts/design-system-api.mjs` reads,
with each type they name from another item, and builds `llms.txt` from `scripts/llms/llms.md` and `llms-full.txt` from
all of them. Every build has them, and the dev server answers them too. The Markdown files are an
[Open Knowledge Format](https://github.com/GoogleCloudPlatform/open-knowledge-format) v0.2 bundle: each page and
reference page opens with YAML front matter whose `type` makes it a concept, and `/index.md` and `/reference/index.md`,
which OKF reserves for indexes, list them with relative links. Links inside the pages are absolute URLs to the site, so
a reader of one fetched file follows them without resolving anything. The site serves the Markdown and `.txt` files as
UTF-8 `text/plain` through `public/_headers`: some fetch tools read `text/markdown` as HTML and drop the JSX in its
code. A live example on a docs page goes in `<Live>` from `src/pages/docs/twin.tsx`, which the Markdown leaves out. The
build fails on a page whose Markdown keeps an interactive element or skips a heading level; a static example outside
`<Live>` shows in the Markdown. A page reads `useTwin()` to write something for the Markdown alone, as Foundations does
with each token's values and Overview with the README's requirements and limits.

A reference page says what a component takes beyond its props table, such as "ThemeProvider also takes the attributes
of `<div>`, such as `className`", from how its props type is written. The type can't say where the component puts
each attribute, so `TAKES` in `tests/llms.spec.ts` lists every such sentence and renders the component with the
attribute it names. A new component's sentence fails there until you read it against the component and add it. An
attribute the component puts somewhere else, such as Checkbox's `className` on its wrapper, is declared in the props
type with a doc comment that says where, so it's a row of the table.

Registry files use relative imports (`../list`) that match where they install (`components/lede/…`). Every file that
installs is listed in `registry.json`. The `index.ts` barrels are for this repo only and don't install.
`npm run registry` builds each item's JSON from `registry.json` into `public/r`.

Edit tokens in `tokens/tokens.json` (the CSS is generated from it), and list every new registry file in `registry.json`.
`npm run registry` fails if a registry file imports something its item doesn't install. Add the item that provides it
to `registryDependencies`, or the package to `dependencies`. It also fails a dynamic import with a computed path, two
files with one target and a file under `registry/` that no item lists.

`npm run registry` also fails if a color has no pair or falls below its contrast floor. A new color token or
`color-mix()` goes in `tokens/contrast.json`, with what it can sit on, and every pair meets its floor. In the
high-contrast themes (`light-hc` and `dark-hc`), every rule that paints a control fill draws an `--input` edge, or
`tokens/contrast.json` lists it as no control, with a reason.
`npm run contrast -- --report` prints every pair.

The same command fails on a number or color in registry CSS that comes from no token. A named color such as `white`
and a Tailwind palette utility in `@apply`, such as `bg-red-500`, are colors too. A choice is a token in
`tokens/tokens.json`, and a value that follows from tokens is a `calc()` of them. The few numbers that are neither, such
as zero, hairlines and the `2` that doubles a token in a `calc()`, are listed in `tokens/literal-exceptions.json` with
their reasons, and an entry nothing matches fails the build. A number in a media or container query equals a
`breakpoint` token in the same unit. Window breakpoints are em, the browser's text size in a media query, so they're
for `@media` and `@custom-media` only. Write them in range syntax, `(width < 56.25em)`, so a query that stops short of
one needs no smaller number. DataTable's card width, `breakpoint-card-narrow`, is px, because em in `@container` is the
container's font size, and it can also be 0.02px less in a `max-width` query.
`npm run literals -- --report` prints what each entry and breakpoint covers.

## Rules

- **Semantic HTML first.** Use the native element if one exists: `<button>`, `<a href>`, `<fieldset>`, `<nav>`,
  `<section>` with a heading, `<ul>`. Base UI comes in only when HTML can't do the interaction, and ARIA only for what
  HTML can't express. Navigation is a link and an action is a button. No `div role="button"`, and no interactive
  element inside another.
- **One h1 per screen.** It's the PageHeader's, and it takes focus on navigation. Regions are named, and headings step
  down one level at a time.
  Within a region, each control's name says what it acts on, so no two of one role share a name: "Archive Quarterly
  review", not "Archive" on every row. A screen reader user and an agent both pick a control by role and name.
- **Focus.** Focus lands where the person acts next: the h1 to read, the first field that needs input to type and the
  primary button to confirm. Enter acts, and Escape backs out one layer per press. Back and back links return to where
  the person was. Each change moves focus once, in the same task, so `<body>` never shows, and an announcement follows
  it. `tests/focus-table.ts` is the source of truth. Its `test.fixme` rows say what they wait for, and a pull request
  that adds a screen or an action adds its rows there. An app in `integrations/` keeps its focus specs in its own
  tests, beside the screens it builds, since the root suite doesn't build it.
- **Progressive disclosure.** Every screen, section and row leads with its takeaway (`summary`). Affordances stay quiet
  and appear at the point of use. Expert paths, such as swipe, always have a visible twin.
- **Tokens only.** Components use no raw colors or radii. They use shadcn's names (`--primary`, `--muted-foreground`)
  or Lede's extras, and text on a tint uses `--ld-primary-on-tint`. Radii derive from `--radius` and `--radius-step`,
  so nested corners are concentric.
- **Prefixes.** Component classes start `ld-`, and component custom properties start `--ld-`. Tokens from
  `tokens/tokens.json` keep their plain names (`--primary`, `--fill-control`, `--space-4`), type classes are `text-*`
  and docs-site helpers start `docs-`. Two letters keep stacked class lists short. The prefix also sits inside `field-`
  and `build-`, so a search for it uses `(?<![\w-])(--)?ld-`.
- **Stability.** Each registry item's `meta.stability` is `stable` or `experimental`. A new item is experimental for the
  release that adds it, and its props can change in a minor release that the CHANGELOG names. The next release that
  ships it unchanged marks it stable, and from then on a renamed prop keeps its old name for one release, as below.
  The reference page and `llms.txt` say which items are experimental.
- **Names.** A heading prop is `title`. A value callback is named for its controlled prop: `value` and
  `onValueChange`, `checked` and `onCheckedChange`, `open` and `onOpenChange`. A wrapper that passes native input props
  through keeps the DOM's `onChange`. Color that carries meaning is a `tone` declared with `ToneSubset<…>`, so a value
  outside `Tone` fails the build. A registry title names the components you import to use the item, comma-separated
  (`ListGroup, ListRow`), or the hook that is the item (`useServerRows`). Parts and helpers (`GlassToolbarButton`,
  `ThemeScope`, `useDataTable`, `formatCount`) stay out of the title, and the description can name them. `lede-theme`
  and `lede-utils` keep "Lede theme" and "Lede utils". A renamed prop keeps its old name for one release: optional,
  marked `@deprecated` with the release that removes it, and the new name wins when both are passed.
- **Overlays.** Every overlay puts `ThemeScope` directly inside its portal. A portal renders outside its
  `ThemeProvider`'s wrapper, so without it the overlay loses its theme. `tests/theme-scope.spec.ts` checks every file
  in `registry/` for this.
- **Contrast.** Text meets 4.5:1 and UI 3:1. In the high-contrast themes text rises to 7:1, and UI stays at 3:1. Color
  never carries meaning alone.
- **User preferences.** Components respect `prefers-reduced-motion`, `prefers-reduced-transparency` and
  `prefers-contrast`.
- **Decisions.** The docs site's Decisions page (`src/pages/docs/Decisions.tsx`) records each decision about how Lede
  is built: why, its cost and what holds it. A pull request that adds a gate, a test family or a rule adds its entry
  there in the same pull request. A count on the page is computed from the file that owns it.

## Writing

These rules cover every word a reader of Lede sees. Lede's own explanations say what a thing is, what it's for and how
to use it, takeaway first.

That means the docs pages, the demo's content, UI strings and accessible names in components and flows, the README,
the CHANGELOG, registry titles and descriptions, token usage text in `tokens/tokens.json` and comments in files that
install into a project. A change applies the rules to the text it writes or edits and leaves the rest as it is.

### Voice

The voice covers all of it except the demo's sample data (its messages, tasks and people), which follows only the
Conventions, so its characters can say "rather than".

The model is the opening of "Full page with left bar" on the Layouts page: "One left bar and one page that scrolls
beside it. Pick it for an app with three to five places, where each place is a whole screen."

Describe what a thing does and leave the judgment to the reader, without marketing words (*powerful*, *seamless*,
*beautiful*, *effortless*). Contrast framing, which sets a thing against something it isn't (as in "X, not Y", "this,
not that", "isn't just … it's", "rather than" or "more than just"), goes too. Say what it is.

| Before | After |
| --- | --- |
| Lede isn't just a component library. It's a new way to build apps. | Lede is a design system for React: components, blocks and flows, installed from a shadcn registry. |
| Skip link → top bar → `<nav>`, `<main>` and `<aside>` side by side. Side panels collapse and resize; each panel scrolls alone; narrow screens show one at a time. | A top bar over three panels that fill the window. Pick it when people keep several things in view while they work. |

In the second pair, the panel details move into the page body, for the reader who wants them.

### Order

A reader decides in the first screen whether to keep going, so a README or a docs page gives the fastest content
first and opens detail one level at a time, as Lede's own screens do.

1. What it is, in one or two sentences.
2. Who it's for and who it isn't, when that isn't obvious.
3. How to install it.
4. One example that runs.
5. Links to the rest.

Everything else goes a level down: a later section, the docs site or the API reference. A README links to the guide
and doesn't repeat it.

- **State the rule first.** Its exceptions go in the reference. "`--radius` sets every corner" belongs in the README.
  "Capsules and circles aside, and a Button whose label wraps is a rounded rectangle" belongs on the Foundations page.
- **Name three, link the list.** Prose carries at most three examples of a kind. The full list is a table or the page
  that owns it, and a count is computed from the file that owns it.
- **Use a plain word, or define the coined one where it first appears.** "View", "visit", "flow" and "takeaway" mean
  something specific here. A reader meeting one for the first time gets its meaning in the same sentence.
- **Keep process out of the product's pages.** Test file names, how the site is published and how CI picks what to
  run live in CONTRIBUTING.md.
- **Show what a sentence would describe.** A screenshot for something visible, a short recording for something that
  changes, and a diagram for a relationship among three or more parts. Each has alt text that says what it shows.

| Before | After |
| --- | --- |
| Blocks: AppShell and WorkbenchShell for page layouts, PageHeader, SummaryCard, MasterDetail, FormSection, StepIndicator, EmptyState, SelectionBar, AccentPicker and DataTable. DataTable is a `<table>` with sorting, selection, row links, row actions and optional cards for narrow containers. (the README's old Blocks bullet) | Blocks: the larger parts of a screen. AppShell, PageHeader and DataTable are three. (a table row, with a link to the Blocks page) |
| Components: ThemeProvider, Button, SegmentedControl, Switch, TextField, Checkbox, Avatar, Card, ListGroup with ListRow, Disclosure, Table and GlassBar with GlassToolbar. | Components: primitives, each a native element where HTML has one. Button, Switch and ListGroup are three. (with a link to the Components page) |
| Lede renders on the client only, so use it in a Vite app or another client-only React app. It doesn't support server rendering yet: registry files have no `'use client'`, so Next's App Router fails at build. (a paragraph before the install steps) | "a client-rendered React 19 project, such as a Vite app" in the requirements sentence, with the Next detail under Limits. |

### Reviewing copy

Before a release, and in any pull request that changes a README or a docs page, read the page as a newcomer and check:

- The first screen says what it is and how to install it.
- No sentence persuades. Each one says what a thing is, what it's for or how to use it.
- Each paragraph has one job, and a detail only some readers need is linked.
- Every coined term is defined where it first appears.
- A visual stands wherever prose describes something a reader could see.

### Conventions

- US English: color, gray, behavior, center, summarize, memoize, canceled. Identifiers keep the spelling of what they
  name (`aria-labelledby`).
- No serial comma: "sorting, paging and states". Where a list reads ambiguously without one, reword it.
- Summaries (the `summary` prop, a page's intro, a registry description) are at most two sentences, and a semicolon
  ends a sentence. Detail moves to the body, the API reference or tests.
- Props, string values a prop takes (`"cards"`), CSS properties, elements, file paths and commands are code. Component
  names and titles stay plain. In JSX, wrap code in `<code>`. Token usage text, registry descriptions, Markdown and
  comments take backticks.
- Strings in `.ts` and `.tsx` files that render or are announced, and token usage text, use curly quotes and
  apostrophes (’ “ ”) outside code, so install commands and code samples keep straight ones. Markdown files and
  comments, JSDoc included, can use straight ones.
- Dates and times follow en-US: "Friday, November 6", "Nov 6, 2026", "9:41 AM". Installed components format with the
  reader's locale. The demo and docs pass `'en-US'`.
- Notes on Lede's own plans and progress ("SEED", "No CSS reads it yet") and issue numbers stay in issues and pull
  requests. A limit the reader needs to know, such as client-only rendering, stays.

### Comments in installed files

JSDoc on a value says what it is, its default and its key constraint. Other comments say why. Each takes a line or
two, and invariants and edge cases live in tests.

```ts
/** Width in px, from 200 to 480. Default 280. */
```
