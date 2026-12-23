# Lede

> Lede {{VERSION}} is a design system for React: components, blocks, page layouts and hero flows, installed from a shadcn registry. Every screen, section and row leads with its takeaway, and detail opens on request.

Lede renders on the client only, so it suits a Vite app or another client-only React app. Install from a release's registry, `https://lede.cloudcompute.com/r/v{{VERSION}}/{name}.json`, added to `components.json` as `@lede`. Every item's file is at that URL with its name, such as `button` or `data-table`, and the release's index is `https://lede.cloudcompute.com/r/v{{VERSION}}/registry.json`. A release's files never change.

An item marked Experimental below is new in a recent release, and its props can still change in a minor release.

Each docs page has a Markdown version at its address plus `.md`, such as https://lede.cloudcompute.com/components.md, with https://lede.cloudcompute.com/overview.md for the home page, and each registry item has a reference page. The links under Docs and the item sections go to them, and [llms-full.txt](https://lede.cloudcompute.com/llms-full.txt) holds all of them in one file. Together they're an Open Knowledge Format v0.2 bundle, whose index is [index.md](https://lede.cloudcompute.com/index.md).

## Start here

Read the smallest file that answers the task. Each size is this build's, in kilobytes of UTF-8 text.

- [Install Lede in an app](https://lede.cloudcompute.com/overview.md) ({{SIZE /overview.md}}): what a project needs, the install steps and the limits
- [Choose a part](https://lede.cloudcompute.com/choose.md) ({{SIZE /choose.md}}): what you're building, and the component, block or flow that does it. Then read that item's reference page
- [Lay out a page](https://lede.cloudcompute.com/layouts.md) ({{SIZE /layouts.md}}) and [compose blocks](https://lede.cloudcompute.com/blocks.md) ({{SIZE /blocks.md}}): the page layouts and the larger parts of a screen, with code
- [Use one item](https://lede.cloudcompute.com/reference/index.md) ({{SIZE /reference/index.md}}): the list of reference pages. A reference page holds one item's install command, import line, props, example and types, and is {{SIZE reference}}. The item sections below give each item's import line
- [Build a plain HTML page or a Claude artifact](https://lede.cloudcompute.com/r/artifacts.md) ({{SIZE /r/artifacts.md}}): Lede with no build step or React. A page to start from, custom elements for everyday controls and the rules. For a component it doesn't cover, [html.md](https://lede.cloudcompute.com/r/html.md) ({{SIZE /r/html.md}}) has every component's props and markup
- [Change a color, a size or a space](https://lede.cloudcompute.com/foundations.md) ({{SIZE /foundations.md}}): every token and its values
- [Read everything in one file](https://lede.cloudcompute.com/llms-full.txt) ({{SIZE /llms-full.txt}}): this file, every docs page and every reference page without its types. Fetch it when a task needs most of Lede at once and the reader has room for it

## Docs

{{DOCS}}

{{ITEMS}}

## Registry

- [Registry index](https://lede.cloudcompute.com/r/registry.json): JSON that lists every item of the latest release, with its name, type, title, description, dependencies and file paths
- [Button](https://lede.cloudcompute.com/r/button.json): one item's JSON, with the source of each file, as `npx shadcn@latest add` reads it
- [Next index](https://lede.cloudcompute.com/r/next/registry.json): the same list for the head of `main`, which changes with each merge; its items are at `/r/next/{name}.json`

## No build step

A page with no build step, such as a plain HTML file or a Claude artifact, links these files from the npm package `lede-design` on jsDelivr: `https://cdn.jsdelivr.net/npm/lede-design@{{VERSION}}/<file>`. A Claude artifact may load from `cdn.jsdelivr.net`, and from no host of Lede's own. Lede's site serves the same files at `https://lede.cloudcompute.com/r/<file>` for this release and at `https://lede.cloudcompute.com/r/v{{VERSION}}/<file>` for good.

- [artifacts.md](https://lede.cloudcompute.com/r/artifacts.md): the short guide, with a page to start from, each custom element and Lede's rules. Read it first
- [html.md](https://lede.cloudcompute.com/r/html.md): the full guide, with each component's props and markup
- [lede.css](https://lede.cloudcompute.com/r/lede.css): every token in four themes, every component and block. Enough for a page on its own
- [lede-elements.js](https://lede.cloudcompute.com/r/lede-elements.js): everyday controls as custom elements, such as `<ld-switch>`, with no React. Experimental
- [lede.js](https://lede.cloudcompute.com/r/lede.js): every component, block and flow as `window.Lede`, loaded after `react.js` and `react-dom.js` from the same folder

## Agents

- [Agent skill](https://raw.githubusercontent.com/fairchild/lede-design/v{{VERSION}}/.claude/skills/lede-design-system/SKILL.md): the `lede-design-system` skill for this release, the rules for building and reviewing UI with Lede. To install it for Claude Code, save it as `.claude/skills/lede-design-system/SKILL.md` in the project
- [json-render chat recipe](https://raw.githubusercontent.com/fairchild/lede-design/main/integrations/json-render-chat/AGENTS.md): the steps, in order, for a chat whose replies hold Lede screens, on the AI SDK and json-render
- [README](https://raw.githubusercontent.com/fairchild/lede-design/main/README.md): what Lede is and how to install it. Its Limits section covers server rendering, the page background and installing from the registry URL

## Claude

These two links are readable only inside Claude, such as a claude.ai chat or Claude Code. A fetch from anywhere else gets a script page without their contents.

- [Lede design system on claude.ai](https://claude.ai/artifact/Cw9GgaD1zxRk9ewxGMHv4x): the maintainers' own, which opens only for people it's shared with. It holds the tokens, the whole stylesheet (`project/components/bundle.css`), every component as `window.Lede` in `project/components/bundle.js` and a card per component, generated from this repo. Read its `project/README.md` first. An HTML artifact copies the stylesheet with `"files": {"lede.css": {"artifact": "<the design system's link>", "path": "project/components/bundle.css"}}`
- [Lede canvas](https://claude.ai/artifact/7eECQYRQWxSkaJhwRtT4rJ#artboard-15dd8cd198dd): the maintainers' own, with the foundations and components drawn with Lede's own CSS, in four themes
- [A design system of your own](https://raw.githubusercontent.com/fairchild/lede-design/main/docs/claude-design-system.md): why each claude.ai account publishes its own Lede design system, and how, with `npm run design-system -- --url <its link>`

## Source

- [Repository](https://github.com/fairchild/lede-design): the source on GitHub
- [CHANGELOG](https://raw.githubusercontent.com/fairchild/lede-design/main/CHANGELOG.md): what each release changed
- [upgrading.md](https://lede.cloudcompute.com/r/upgrading.md): moving a project to a later release with the edits to its copy kept, and what each release asks of your code
- [CONTRIBUTING](https://raw.githubusercontent.com/fairchild/lede-design/main/CONTRIBUTING.md): the layers, the rules and the writing rules

## Optional

- [Daybook](https://lede.cloudcompute.com/app): the demo app, built from Lede's hero flows
