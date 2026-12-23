import { Fragment } from 'react';
import type { Spec } from '@json-render/core';
import { RouterLink } from '@/router-link';
import { PageHeader } from '@lede/blocks/page-header';
import { SpecView } from '@lede/json-render/spec-view';
import registry from '../../../registry.json';
import { version } from '../../../package.json';
import { CodeExample } from './CodeExample';
import { Live, ReferenceLinks, useTwin } from './twin';
import { REPO } from './DocsLayout';
import { EXAMPLE_APPS } from './integration-apps';
import spec from './examples/json-render-spec.json';
import SPEC_CODE from './examples/json-render-spec.json?raw';
import SPEC_VIEW_CODE from './samples/json-render.tsx?raw';

const ITEM = registry.items.find((item) => item.name === 'json-render')!;
const INSTALL_CODE = `npx shadcn@latest registry add '@lede=https://lede.cloudcompute.com/r/v${version}/{name}.json'
npx shadcn@latest add @lede/theme-provider @lede/json-render`;
const folder = (name: string) => `${REPO}/tree/main/integrations/${name}`;
/** The maintainers' own design system on claude.ai, generated from this repo by `npm run design-system`. */
const DESIGN_SYSTEM_URL = 'https://claude.ai/artifact/Cw9GgaD1zxRk9ewxGMHv4x';
/** A canvas of Lede's foundations and components, drawn with Lede's stylesheet. */
const CANVAS_URL = 'https://claude.ai/artifact/7eECQYRQWxSkaJhwRtT4rJ#artboard-15dd8cd198dd';
/** Why each account publishes its own design system, and how. */
const GUIDE_URL = `${REPO}/blob/main/docs/claude-design-system.md`;
const ARTIFACT_CODE = `"files": {
  "lede.css": { "artifact": "<your design system's link>", "path": "project/components/bundle.css" }
}

<link rel="stylesheet" href="lede.css">
<div class="ld-theme" data-theme="light" data-surface="grouped">…</div>`;

/** Where this release's files for a page with no build step live; they never change. */
const FILES = `https://lede.cloudcompute.com/r/v${version}`;
/** The latest release's copies, which the site serves from its own build. */
const LATEST = 'https://lede.cloudcompute.com/r';
/** The same files in the npm package, on a CDN that Claude artifacts may load from. */
const CDN = `https://cdn.jsdelivr.net/npm/lede-design@${version}`;
const LOOKS = registry.items.filter((item) => item.name.startsWith('look-')).map((item) => item.name.slice('look-'.length));
const PAGE_CODE = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Alerts</title>
  <link rel="stylesheet" href="${CDN}/lede.css">
  <script src="${CDN}/lede-elements.js" defer></script>
</head>
<body>
  <ld-page heading="Alerts" summary="Push on, email off">
    <ld-list heading="Channels">
      <ld-row heading="Push"><ld-switch name="push" checked></ld-switch></ld-row>
      <ld-row heading="Email"><ld-switch name="email"></ld-switch></ld-row>
    </ld-list>
  </ld-page>
</body>
</html>`;
const INSTRUCTIONS_CODE = `When I ask for a web page, an HTML file or an artifact with a UI, build it with Lede, unless I name another design system.
- Before building, read ${CDN}/artifacts.md. It's short: a page to start from, custom elements for everyday controls, and Lede's rules.
- Link lede.css and lede-elements.js from that folder, pinned to that exact version. Claude artifacts may load from cdn.jsdelivr.net, so the links work there as they are.
- Build the page from the elements, such as <ld-page>, <ld-list>, <ld-row> and <ld-switch>. They work with no React.
- For a component artifacts.md doesn't cover, such as a Table, search html.md in the same folder and copy its markup as it is: its elements, classes and ARIA attributes.
- For a DataTable, a chat or a whole flow, load react.js, react-dom.js and lede.js from the same folder, in that order, and mount the component from window.Lede.
- Show code, commands and logs as CodeBlock markup and load lede-copy.js (or lede.js), so each block has a copy button.
- Style anything of your own with Lede's tokens, such as var(--primary) and var(--space-4), in place of your own colors and sizes.`;

/** "a, b and c", each in code: Lede’s lists have no serial comma. */
const codeList = (names: string[]) => names.map((name, i) => (
  <Fragment key={name}>{i === 0 ? '' : i === names.length - 1 ? ' and ' : ', '}<code>{name}</code></Fragment>
));

export function Integrations() {
  const twin = useTwin();
  return (
    <div className="ld-flow">
      <PageHeader title="Integrations" back={{ href: '/', label: 'Overview' }} summary="Each integration runs Lede beside another project. A plain HTML page or a Claude artifact links Lede’s stylesheet with no build step, and json-render draws Lede screens from JSON specs, such as a model’s reply." />
      <section aria-labelledby="html" className="docs-section">
        <h2 id="html" className="text-title-3">HTML pages and artifacts</h2>
        <p className="docs-intro">A page with no build step links Lede’s stylesheet, and a small script that adds everyday controls as custom elements, such as <code>{'<ld-switch>'}</code>. It needs no React. Each release publishes the files to npm as <code>lede-design</code>, so a CDN serves them at <code>{CDN}/</code>, and Lede’s site at <code>{FILES}/</code>. A release’s files never change.</p>
        <ul className="docs-rules list-disc">
          <li><a href={`${LATEST}/artifacts.md`}><code>artifacts.md</code></a>: the short guide, for people and agents. A page to start from, each element and the rules. Read it first.</li>
          <li><a href={`${LATEST}/html.md`}><code>html.md</code></a>: the full guide. A page to start from, the themes, Lede’s rules, and every component’s props and markup, in one file.</li>
          <li><a href={`${LATEST}/lede.css`}><code>lede.css</code></a>: every token in four themes, and every component and block. Enough for a page on its own.</li>
          <li>{codeList(LOOKS.map((look) => `lede-${look}.css`))}: a look each, loaded after <code>lede.css</code> with <code>data-look</code> beside <code>data-theme</code>.</li>
          <li><code>lede-elements.js</code>: a page, lists, switches, segmented controls, disclosures, dialogs, fields and row menus as custom elements, with no React. Experimental.</li>
          <li>{codeList(['react.js', 'react-dom.js', 'lede.js'])}: React 19 and every component as <code>window.Lede</code>, for a DataTable, a chat or a flow.</li>
          <li><code>lede-copy.js</code>: a copy button on each CodeBlock, with no React. <code>lede.js</code> adds them too.</li>
        </ul>
        <CodeExample label="Lede on an HTML page" language="html" code={PAGE_CODE} defaultOpen />
        <p className="docs-intro">A Claude artifact loads stylesheets and scripts only from a few CDNs, jsDelivr among them, so the CDN links work in one as they are. To have Claude build pages and artifacts with Lede, paste these lines into your instructions for Claude, such as a project’s instructions on claude.ai or <code>CLAUDE.md</code> in Claude Code:</p>
        <CodeExample label="Instructions for Claude" language="text" code={INSTRUCTIONS_CODE} defaultOpen />
      </section>
      <section aria-labelledby="claude" className="docs-section">
        <h2 id="claude" className="text-title-3">Claude</h2>
        <p className="docs-intro">In a design canvas or a deck on claude.ai, Claude builds with Lede from a design system: an artifact that holds Lede’s tokens, its whole stylesheet and its components, working, generated from this repo. Claude reads its README first. A design system belongs to the account that publishes it, so each account or team publishes its own, in a few minutes.</p>
        <ul className="docs-rules list-disc">
          <li><a href={GUIDE_URL}>Lede on claude.ai: a design system of your own</a>: why, how to publish it and how to keep it current.</li>
          <li><a href={DESIGN_SYSTEM_URL}>The Lede design system</a> and <a href={CANVAS_URL}>the Lede canvas</a>: the maintainers’ own, which open only for people they’re shared with.</li>
          <li>A React app in Claude Code installs from the registry, as <RouterLink href="/#install">Overview → Install</RouterLink> shows. The repo’s <code>lede-design-system</code> skill gives Claude the layers and the rules.</li>
        </ul>
        <p className="docs-intro">With a design system, an HTML artifact can copy the stylesheet from it in place of <code>lede.css</code>:</p>
        <CodeExample label="Lede in an HTML artifact" language="html" code={ARTIFACT_CODE} />
      </section>
      <section aria-labelledby="json-render" className="docs-section">
        <h2 id="json-render" className="text-title-3">json-render</h2>
        <p className="docs-intro">SpecView draws a <a href="https://github.com/vercel-labs/json-render">json-render</a> spec with Lede, so a model’s reply can be a screen. <code>catalog</code> lists the components a model may use and goes into its prompt, <code>registry</code> draws each one and <code>check</code> finds the props a spec gets wrong.</p>
        <ReferenceLinks items={['json-render']}>
          <CodeExample label="Install commands for SpecView" language="shell" code={INSTALL_CODE} defaultOpen />
          <CodeExample label="Code for SpecView" language="tsx" code={SPEC_VIEW_CODE.trim()} />
        </ReferenceLinks>
        <p className="docs-intro docs-note">The item brings the Lede components it draws and these npm packages, json-render’s at an exact version: {codeList(ITEM.dependencies ?? [])}. Then import Lede’s CSS once, as <RouterLink href="/#install">Overview → Install</RouterLink> shows.</p>
      </section>
      <section aria-labelledby="json-render-example" className="docs-section">
        <h2 id="json-render-example" className="text-title-3">A spec drawn by SpecView</h2>
        {/* The Markdown build leaves the drawn spec out, so it says what SpecView does with it. */}
        <p className="docs-intro">{twin ? 'SpecView draws this spec as a screen, and a model writes the same JSON from the catalog.' : 'SpecView draws this spec on the page, so its switches work. A model writes the same JSON from the catalog.'}</p>
        <Live><div className="docs-spec">
          <SpecView spec={spec as Spec} headingLevel={3} />
        </div></Live>
        <CodeExample label="The spec as JSON" language="json" code={SPEC_CODE.trim()} defaultOpen />
      </section>
      <section aria-labelledby="example-apps" className="docs-section">
        <h2 id="example-apps" className="text-title-3">Example apps</h2>
        <p className="docs-intro">Each is a small app in the repo’s <code>integrations/</code> folder, with its own <code>package.json</code>. CI builds and tests each one on every pull request.</p>
        <ul className="docs-rules list-disc">
          {EXAMPLE_APPS.map((app) => (
            <li key={app.folder}>
              <a className="docs-path" href={folder(app.folder)}><code>integrations/{app.folder}</code></a>: {app.summary}
              {app.recipe ? <> To build it in your app, follow its <a className="docs-path" href={`${REPO}/blob/main/integrations/${app.folder}/${app.recipe}`}>recipe for a coding agent</a>.</> : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
