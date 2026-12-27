# Lede — working in this repo

This file is for coding agents of any kind. `CLAUDE.md` imports it, so Claude Code reads the same text.

Lede is a design system: Base UI primitives, semantic HTML, tokens as shadcn variables, shipped as a shadcn
registry, with layouts (blocks) and hero flows. The docs site and demo app are the test bed.

Read `CONTRIBUTING.md` before a non-trivial change. It holds the layers, the rules, the Writing section and what a pull
request needs, and this file doesn't repeat them. What follows is what an agent needs on top: the commands and how CI
picks what to run.

## Commands
- `npm run dev` — site at http://localhost:5173
- `npm run build` — tokens → registry (each item's JSON gains its reference page, from `scripts/llms/registry-docs.mjs`;
  then `scripts/build-web.mjs` adds the no-build files, `lede.css`, `lede.js`, `lede-elements.js` (from `elements/`), `html.md`, `artifacts.md` and the rest, to `public/r/`
  and writes them as the npm package `lede-design` to `dist-npm/`, from the design system it builds first) →
  typecheck → site (`dist/`, includes `dist/r/`, and from `scripts/llms/` each
  docs page's `.md`, `dist/reference/`, the Open Knowledge Format indexes `index.md` and `reference/index.md`,
  `llms.txt` and `llms-full.txt`, which `npm run dev` serves too)
- `npm test` — Playwright + axe on every route, in light, dark, light-hc and dark-hc on desktop and in light and
  dark-hc on a phone (run `npm run build` first).
  It builds and serves its own copy, `dist-fixtures/`, with the `/fixtures/*` test pages, and a second on the next
  port, `dist-strict/`, with React's development build, where the `strict-desktop` project runs the focus specs under
  StrictMode, and the swipe rows with the phone's viewport and touch. `npm run dev` has the fixture pages too; `dist/` leaves them out.
  First run: `npx playwright install chromium`. To use a Chromium you already have: `PW_CHROMIUM=/path/to/chrome npm test`.
  To run beside another server, use a free port of your own: `PW_PORT=4571 npm test`. Tests default to port 4300, away
  from `npm run preview` (4173), because outside CI they reuse whatever server is on their port; a first check fails
  if that server has no fixture pages.
- `node benchmarks/docs-agent/run.mjs` — the docs benchmark: a fresh agent builds a screen from `llms.txt` alone, and
  the harness records what it read and checks what it built. It spends money, so nothing runs it automatically.
  `benchmarks/docs-agent/README.md` covers options and fairness.
- `node benchmarks/screen-agent/run.mjs` — the screen benchmark: a fresh agent does a job in Daybook with browser tools
  only, and the harness counts what it took and checks what the screen holds. It spends money too.
  `benchmarks/screen-agent/README.md` covers options and fairness.
- `SMOKE_URL=https://lede-preview.cloudcompute.com npx playwright test -c playwright.smoke.config.ts` — the smoke
  tests in `smoke/`, which read a deployed site: key pages render, every registry item and the llms files are served,
  and the Worker's 404s and Markdown answers hold. `deploy-preview.yml` runs them after each deploy to develop, against
  the build it just made, and *Approve the release* waits for them to pass on the release's commit. The preview run
  also records screenshots of key pages (`SMOKE_SCREENSHOTS=record`), and `deploy.yml` runs the same tests on production
  after a release and compares its pages with them (`compare`).
- `VISUAL=record npx playwright test -c playwright.visual.config.ts` — screenshots of each look in light and dark on
  the routes in `visual/looks.spec.ts`, from the build in `dist/` (run `npm run build` first). `VISUAL=compare` compares
  them with the recorded ones in `visual-baseline/`; every run also writes its own to `visual-screenshots/`. The
  *Visual* workflow records on each push to develop and compares on each pull request into it, reporting differences
  in the run's summary without failing (it isn't part of `check`). Screenshots differ between machines, so compare
  only against a baseline recorded on the same one.
- `npm run contrast` — the contrast gate alone; `npm run contrast -- --report` prints every pair.
- `scripts/preview-pr.sh <N>` — builds pull request N and uploads it as the Worker Preview `pr-<N>` (`--dry-run`,
  `--comment`, `--delete`). `CONTRIBUTING.md` covers credentials.
- Branches: open pull requests into `develop`; `main` changes only at a release. Releasing is in `docs/releasing.md`.
  Only a repo admin or the release app can create the `vX.Y.Z` tag that deploys the site. Start a release with the
  *Prepare a release* workflow (or `scripts/prepare-release.mjs`); Michael approves it in the `release` environment,
  and the workflows merge, tag and deploy.
- `npm run design-system` — writes Lede's design system for claude.ai to `dist-design-system/project/`.
  CONTRIBUTING.md says how to publish it.
- CI runs what a PR into main can affect, and `check` is the one status to read. `scripts/ci-tier.mjs` sorts the PR's
  diff against main. A diff of only Markdown the site doesn't render (the root `CHANGELOG.md`, `CONTRIBUTING.md`,
  `AGENTS.md` and `CLAUDE.md`, plus Markdown in `docs/` and `.claude/`), of files under `integrations/` or `benchmarks/`
  that still exist, or of these together, runs the build. Overview renders the README's
  install steps, so a README diff runs everything. A diff of only `.ts` files under `tests/`, none of them deleted,
  runs the build and the specs that change or import a changed helper. Any other diff runs the build and the whole
  suite in shards, with `perf` on a runner of its own. A PR into another branch, a push to main and a manual run
  always run everything. The `integrations` job, which `check` needs, runs each `integrations/` entry's own build and
  tests on every PR. The `@source not` lines in `src/styles/globals.css` keep Tailwind from scanning those Markdown
  files, `tests/`, `integrations/`, `benchmarks/` and `scripts/design-system/`, so none of those diffs reaches the
  site's CSS, and they change with the script's lists. If the site starts to render one of those Markdown files, take
  it out of both. `scripts/design-system/` stays out of the CSS but not out of the script's lists, since the registry
  build turns its templates into `/r/html.md` and `/r/artifacts.md`. So does `scripts/upgrade/`, which becomes `/r/upgrading.md` and the npm package's
  `upgrade` command. One more, `scripts/llms/`, keeps the Markdown
  generator's selector strings out of the CSS; it stays out of the script's lists, since its diffs change the built
  Markdown. So does `elements/`, the custom elements for pages with no build step, which only `lede.css` and
  `lede-elements.js` carry. So does `smoke/`, the deployed-site checks above, which CI doesn't run: a diff there runs
  everything.

## Working from a project thread

How the agent threads that do most of the work here land a change. CONTRIBUTING.md still holds the rules.
- One branch per thread. Open the pull request into `develop`, as a draft, and fill in
  `.github/pull_request_template.md`. Never push to `develop`, `main` or a tag; once `docs/repo-settings.md` is
  applied, the rulesets refuse it.
- Before opening the pull request, and again before marking it ready, run one round of code review on the diff against
  `develop`, fix what's real, and write what it found and what could still be wrong under *Review*.
- A visible change carries light and dark screenshots for each look (lede, skeuo, brutal, broadsheet) under
  *Screenshots*. The *Visual* run on the pull request takes them all (its `visual-screenshots` artifact) and lists the
  ones that differ from develop in its summary. Read that list before marking the pull request ready: every
  difference is intended, or it's a bug.
- Merge when `check` passes; that's standing approval for pull requests into `develop`. Turn on auto-merge (squash)
  where the repo allows it, rather than waiting on the result.
- Parallel threads all add to `## Unreleased` in CHANGELOG.md. On a conflict there, keep both sides.
- An item added to, renamed in or removed from `registry.json` changes the lists under *Choose the layer* in
  `.claude/skills/lede-design-system/SKILL.md` too (a primitive is item 3); `tests/skill.spec.ts` checks them.
- Changes to `.github/workflows/` or the release scripts are bundled into one thread per release cycle, not made ad
  hoc while a release is in flight.
