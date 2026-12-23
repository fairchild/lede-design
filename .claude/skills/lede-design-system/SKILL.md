---
name: lede-design-system
description: Use when building, designing or reviewing UI with the Lede design system — when asked to use Lede, or when a project includes Lede (components/lede/, an @lede shadcn registry, Lede tokens).
---

# Lede design system

Lede is a content-first design system inspired by Apple's Human Interface Guidelines. Its principles are **Hierarchy, Harmony, Consistency** and **Progressive disclosure**. It's built on Base UI with semantic HTML, uses shadcn/ui variable names, and has four themes: `light`, `dark`, `light-hc` and `dark-hc`.

## Where it lives
- **Source repository:** the repo that holds `tokens/tokens.json`. Its public address is github.com/fairchild/lede-design, and the docs site and hosted registry are at lede.cloudcompute.com.
  - `tokens/tokens.json`: the single source for every token.
  - `registry/lede/`: primitives. `blocks/` holds layouts and higher-level components; `flows/` holds the hero flows.
  - `src/`: the docs site and demo app.
  - `registry.json`: the shadcn registry.
  - `CONTRIBUTING.md`: the layers, the rules and the Writing section. `AGENTS.md`: the commands and how CI picks what to run.
- **In a project that uses Lede:** components are under `components/lede/` (with `blocks/` and `flows/`), styles are under `styles/lede/`, and `components.json` may map `@lede` to a registry URL.
- **A Lede design system on claude.ai**, generated from this repo by `npm run design-system`: the person's own, or one shared with them. Read its `project/README.md` first, then its tokens and each component's card, which has the React sample, the HTML it renders and a live preview. `project/components/bundle.js` is every component as `window.Lede`, on the React 19 in `project/components/lib/`. Each account publishes its own, as `docs/claude-design-system.md` in the source repository says. The maintainers' own is https://claude.ai/artifact/Cw9GgaD1zxRk9ewxGMHv4x, which opens only for people it's shared with.

Read the repo's current `README.md` or `CONTRIBUTING.md` before building. Token names and component APIs change, so don't work from memory.

## Choose the layer
1. A **flow**, if one fits: `DailyBriefFlow`, `InboxFlow`, `SettingsFlow` / `AppearanceFlow`, `OnboardingFlow`, `ProfileFlow`, `SignInFlow`.
2. Otherwise compose **blocks**: `AppShell`, `WorkbenchShell`, `Page` / `Stack`, `PageHeader`, `SummaryCard`, `StatusList`, `AgentChanges`, `AgentMark`, `AgentPlan`, `AgentQuestions`, `Chat`, `CommandPalette`, `CommandSearch`, `MasterDetail`, `FormSection`, `StepIndicator`, `EmptyState`, `SelectionBar`, `AccentPicker`, `DataTable` (with `useServerRows` for server-side rows), `FilterBar`, `TrendChart`.
3. Build from **primitives**: `Button`, `SegmentedControl`, `Switch`, `TextField`, `Select`, `RadioGroup`, `SearchField`, `Card`, `ListGroup` / `ListRow`, `StatusText`, `CodeBlock`, `Checkbox`, `Table` (table parts, with an optional collapsible caption), `Disclosure`, `AlertDialog`, `Dialog` (with `DialogClose`), `Notice`, `ToastProvider` (with `useToast`), `Avatar`, `GlassBar` / `GlassToolbar`, `ThemeProvider`, `ThemeScope`, `LinkProvider`.

Flows are router-agnostic: data, hrefs and callbacks go in, and they do no fetching. Add a new pattern only when no existing one fits, and document why.

## By context
- **Working in the Lede repo:** follow `CONTRIBUTING.md` and `AGENTS.md`. Edit `tokens/tokens.json`, never generated CSS. `npm run build` and `npm test` (Playwright + axe in all four themes) must pass.
- **Another React app:** a Vite or Next.js app, for example. In Next, set `"rsc": true` in `components.json`, put `ThemeScript` first inside `ThemeProvider`, and keep the link adapter and anything with a callback or a dotted part such as `Table.Root` in files that start with `'use client'`; the README's "Use it in a Next.js app" has the code. Install from the hosted registry, following the README's "Use it in a shadcn project": add `https://lede.cloudcompute.com/r/v<version>/{name}.json` as `@lede`, pinned to a release, then `npx shadcn@latest add @lede/theme-provider @lede/<item>`. Each component brings in `lede-theme`. Import `styles/lede/index.css` after the shadcn globals. Wrap the app in `<ThemeProvider surface="grouped" className="min-h-dvh">`, so the page itself takes the theme, and in `LinkProvider` with the router's link component.
- **Moving an app to a later release:** commit, then run `npx lede-design@<version> upgrade` in the folder with `components.json`. It keeps the edits made to Lede's files. Settle the conflicts it lists, read the files it merged and make the changes it prints. `https://lede.cloudcompute.com/r/upgrading.md` has the steps. `npx shadcn add -o` would overwrite the edits.
- **A plain HTML page or a Claude artifact, with no build step:** read `https://cdn.jsdelivr.net/npm/lede-design@<version>/artifacts.md` first, pinned to a release (the npm package `lede-design`; `https://lede.cloudcompute.com/r/artifacts.md` is the same file for the latest release). It's short: a page to start from, the custom elements and the rules. Link `lede.css` and `lede-elements.js` from the same folder and build the page from `<ld-page>`, `<ld-list>`, `<ld-row>`, `<ld-switch>` and the others, which work with no React. For a component it doesn't cover, find it in `html.md` in that folder and copy its markup as it is: the elements, classes and ARIA attributes are what the React component renders. For a DataTable, a chat or a flow, load `react.js`, `react-dom.js` and `lede.js` from that folder, in that order, and mount from `window.Lede`. Show code and commands as CodeBlock markup and load `lede-copy.js` (or `lede.js`), so each block has a copy button. A Claude artifact may load from `cdn.jsdelivr.net` but not from Lede's site, so link the CDN, or publish the files as the artifact's own. A Lede design system on claude.ai holds the same stylesheet and scripts. Never invent tokens or class names.
- **A chat whose replies hold Lede screens (AI SDK and json-render):** install `@lede/json-render`, then follow `integrations/json-render-chat/AGENTS.md` in the source repository. It gives the recipe and the mistakes that break it.
- **A design or mockup:** compose from the blocks and flows, and apply the rules below.
- **Changing Lede itself:** change the repo (tokens, then components, then docs and tests), then update any mirror of it, such as a design system page.

## Rules
- **Semantic HTML first.** Use the native element if one exists. Use Base UI only when HTML can't do the interaction. Use ARIA only for what HTML can't express. Navigation is `<a href>` and actions are `<button>`. Never use `div role="button"`, and never nest interactive elements. Name every region. Use one `h1` per screen (PageHeader), and don't skip heading levels.
- **Progressive disclosure.** Every screen, section and row leads with its takeaway: a PageHeader `summary`, a Disclosure `summary`, a ListGroup `summary`, a row `value`. Affordances are quiet (a chevron in `muted-foreground`, a count) and appear at the point of use. Expert paths (swipe, shortcuts) always have a visible twin one level deeper. Nothing opens on its own.
- **Hierarchy.** Glass and `shadow-float` only on controls that float over content. One `filled` button per view.
- **Harmony.** Radii derive from the `--radius` seed (22px by default) and `--radius-step` (8px): `--radius-xl` 30, `lg` 22, `md` 14, `sm` 10, `xs` 6. A child's radius equals the parent's radius minus the padding. Anything pressable is a capsule.
- **Tokens only.** In shadcn naming, `primary` is the brand hue and `accent` is the subtle hover surface. Text on a tinted fill uses `--ld-primary-on-tint`.
- **Overlays.** Every portal, including one inside another overlay, has `ThemeScope` directly inside it. Without it the overlay silently loses its provider's theme.
- **Contrast:** 4.5:1 for text and 3:1 for UI marks. Text rises to 7:1 in the `-hc` themes, and UI marks stay at 3:1. Status always carries a word as well as colour.
- **Respect user settings:** `prefers-color-scheme`, `prefers-contrast`, `prefers-reduced-motion` and `prefers-reduced-transparency`.
- **Copy:** sentence case. Buttons start with a verb and name the outcome. Summaries lead with the number or the state ("2 decisions need you by Thursday"). Errors say how to fix the problem. No emoji.

## When you're done
Go through this list before you say the work is finished. Check what you can, and say plainly what you couldn't.

- **It builds.** In the Lede repo, `npm run build`, then `npm test` and `npm run contrast`. In another project, its own build, typecheck and tests.
- **Structure:** one `h1`, named landmarks, no `div` buttons and no nested interactives.
- **Disclosure:** every level has a summary that someone can act on without opening it.
- **Tokens:** only tokens for colours and sizes, and concentric radii.
- **Overlays:** every portal has `ThemeScope` directly inside it.
- **Themes:** contrast passes and axe is clean in `light`, `dark`, `light-hc` and `dark-hc`. If the project has no axe run, open the screen in each theme and say that you checked by eye.
- **Report:** end with the commands you ran and their exit codes, what you didn't check and why, and anything in Lede's docs that was wrong, missing or out of date.

## When Lede has a bug
A Lede bug is Lede not doing what its docs say: a component that renders or behaves wrongly when used as documented, a registry item or docs link that 404s, a docs example that doesn't work, a token pair that fails contrast, or docs that disagree with the code. When the project uses Lede in a way its docs don't describe, fix that in the project. In the Lede repo itself, fix the bug if it's within the task, and otherwise offer to report it as below.

1. **Work around it and finish the task.** Keep the workaround small and local, with a comment that names the bug, so it can come out when Lede is fixed.
2. **Look for an existing issue** in github.com/fairchild/lede-design, for example `gh search issues --repo fairchild/lede-design "<words>"`.
3. **Offer once to report it.** At the end, in the report, say what the bug is and ask whether to report it to Lede. If an issue already exists, link it and offer to add what you found to it. Don't ask again if the person says no, and don't let the offer hold up the work.
4. **Write a minimal reproduction.** Follow the repo's bug template (`.github/ISSUE_TEMPLATE/bug.md`): what happens, the steps, what you expected, and where (the Lede version from the registry URL, browser, theme). The reproduction is the smallest code that shows the bug using only Lede, with none of the project's own code, names, data or URLs, because the repository is public.
5. **Show it, then file it only on a yes.** Show the person the full title and body. File it (`gh issue create --repo fairchild/lede-design`) only when they agree to that text, then give them the link. If you can't file it, give them the text and https://github.com/fairchild/lede-design/issues/new to paste it into.

## When Lede has no part for it
Lede's registry doesn't cover everything. When a screen needs a part it lacks, or one it has can't do what the screen needs, that's worth telling Lede, because the maintainers can't see what people build around.

1. **Check that it's missing.** Look through https://lede.cloudcompute.com/llms.txt for every item of the release the project uses, and https://lede.cloudcompute.com/choose for the part that fits each need. Names differ between libraries: a "badge" is `StatusText`, "tabs" is `SegmentedControl`.
2. **Build it from what's there and finish the task.** Use a stock shadcn component, which takes Lede's colors, radii and fonts, or semantic HTML with Lede's tokens. Keep it in the project's own folder, never in `components/lede/`, so an update to Lede doesn't touch it.
3. **Look for an existing request**, open or closed, in github.com/fairchild/lede-design.
4. **Offer once, in the report at the end.** Name the part, say what you used in its place and ask whether to request it. Follow `.github/ISSUE_TEMPLATE/feature.md`: what's being built, where Lede falls short and what you tried, in general terms with none of the project's code, names, data or URLs. Show the full title and body, and file it only on a yes to that text, as for a bug. Several missing parts go in one offer.

Never file an issue, comment or reaction without the person's yes. Report a security problem privately, at https://github.com/fairchild/lede-design/security/advisories/new.
