# Changelog

## 0.11.0

Custom elements for pages with no build step, search with a ⌘K palette, Select, RadioGroup, Dialog, Notice and toasts,
Next.js support, agent plans and questions, a filter bar, a sign-in screen, a trend chart, and an upgrade command that
keeps your edits. Chat is steadier, and corners are round again on pages with no build step. The registry for this
release is `https://lede.cloudcompute.com/r/v0.11.0/{name}.json`.

### Upgrading

- Call `catalog.prompt({ mode: 'standalone' })` or `catalog.prompt({ mode: 'inline' })` where you called json-render's
  `prompt()`.
- Take `noun` out of `useDataTable`'s options. `DataTable` still needs it.

### Added

- **Custom elements for pages with no build step** (experimental): `lede-elements.js` adds `<ld-page>`, `<ld-list>`,
  `<ld-row>`, `<ld-menu>`, `<ld-switch>`, `<ld-segmented>`, `<ld-disclosure>`, `<ld-alert-dialog>` and
  `<ld-text-field>`, which look and read like the React components and need no React. A page such as a Claude artifact
  loads about 20 KB of script for them, in place of 800 KB. The controls inside are native, so they submit and reset with a
  form and their `change` events bubble. `artifacts.md` is a short guide to them, and `/integrations` has lines to paste
  into your instructions for Claude. `DataTable`, `Chat`, `CommandPalette` and the flows still need `lede.js`.
- **A switch that works without a script** on those pages: `lede.css` styles a native checkbox as Lede's Switch.
- **CommandPalette and CommandSearch** (experimental, `@lede/command-palette`): one search over pages, records and
  commands, in a modal that ⌘K or Ctrl K opens, or in a field in the page. Words in `items` match as they're typed, and
  `search` asks a second search, such as one by meaning on your server. The two orders blend by rank, and the
  highlighted result stays where it is when the second one answers. Results with `href` are links and those with
  `onSelect` are commands. `CommandButton` is a trigger that shows the keys, and `rankItems` and `fuseRanks` do the
  ranking alone, on a server too. A question such as "how do I change the accent color" finds what its telling words
  name, and `fallback` offers somewhere to go when nothing matches. `/blocks/command-palette` has a live demo and the code. Three new tokens size it:
  `layout-command-max-width`, `layout-command-max-height` and `layout-command-inset`.
- **Select, RadioGroup, Dialog, Notice and ToastProvider** (all experimental). `@lede/select` is a labeled native
  `<select>` with a placeholder, option groups, a hint and an error. `@lede/radio-group` is a native fieldset of radios
  with a line under each option. `@lede/dialog` is a modal for a short task, with a body that scrolls and actions that
  stay in view, and it's a sheet at the bottom of a narrow screen. `@lede/notice` is one line in the page with an action
  such as Undo. `@lede/toast` shows messages above the page with `useToast`, and one with an action stays until it's
  closed. Two new tokens: `layout-sheet-max-width` and `z-toast`.
- **AgentPlan and AgentQuestions** (experimental, `@lede/agent-plan`). AgentPlan lists what an agent means to do and how
  far it is, with a one-line count that's read as it changes. AgentQuestions asks what the agent needs to know in one
  form, with nothing chosen for the person and room for an answer it didn't offer, then shows what was asked and said.
- **FilterBar** (experimental, `@lede/filter-bar`). A search field and a menu of checkboxes for each thing a table narrows
  by, over DataTable. What's chosen is `view.filter`, so a server gets it with the sort, and `filterRows` applies it to
  rows the page already has. A filter's button says what it holds, and the number of rows found is read to screen
  readers.
- **SignInFlow** (experimental, `@lede/sign-in`): a screen for signing in with a password, a code sent by email or another
  account, in any mix. Password managers and a phone's code suggestion fill it, and a failure keeps the email and is read
  aloud. Daybook's is at `/app/sign-in`.
- **TrendChart** (experimental, `@lede/trend-chart`): one measure over time, as a line or columns from zero, under its
  takeaway. The plot reads a point at a time by pointer, touch or arrow keys, and a table holds every number. The left
  bar layout's overview uses it. A new token, `size-chart`, is the plot's height.
- **An upgrade that keeps your edits.** `npx lede-design@<version> upgrade` moves the Lede files in a project to that
  release. It merges Lede's changes into each file you edited, marks the lines you both changed, and prints what to
  change in your own code since the release you were on. `/r/upgrading.md` has the steps and every release's notes.
- **Lede works in Next.js.** Every registry file that runs in the browser starts with `'use client'`, so the App Router
  builds it from a server component. `ThemeScript`, first inside ThemeProvider, gives a dark or high contrast system its
  theme before the page first paints. The README has the setup, and `integrations/next` is an app that CI builds and
  tests.
- **The agent skill asks for what's missing.** When Lede has no part for a screen, the agent builds it from what's
  there, then offers once to request it, and files nothing without a yes.
- **AppShell takes `sidebarHeader`**, content between the brand and the nav on wide screens, such as a CommandButton.
- **The docs have search.** ⌘K or Ctrl K, or the Search button on every page, finds a page, a part by what it's for, or
  a command such as "Use dark mode". It knows the names other libraries use, such as "tabs" for SegmentedControl and
  "accordion" for Disclosure.
- **An agent's own icon** ([#184](https://github.com/fairchild/lede-design/issues/184)): AgentChanges and AgentMark
  take `icon` in place of the spark, for a product with more than one agent, and InboxFlow's notice takes `icon` for a
  mark before its text, such as `<AgentGlyph />` when an agent archived the messages. Each is hidden from assistive
  tech, so the words say who acted. /agent-actions shows them under *More than one agent*.

### Changed

- **Chat feels steadier.** Nothing moves when a reply ends, stops or closes its reasoning, and the view keeps following
  a long reply on a phone. Markdown still arriving shows finished, with bold and code closed and a table held until its
  columns are known (`ChatMarkdown` takes `streaming`). Editing a message sets the draft aside and brings it back, and a
  canceled message returns to the composer. Escape in the conversation stops a reply, files can be pasted, and after a
  tap the on-screen keyboard stays down. `ChatMessage`'s `actions` keeps its room when the list is empty. Copy stays on
  earlier replies while a new one streams, and shows only on a message with text.
- **The chat demo tells one story**: your week, a 1:1 to move with your say-so, old newsletters, an install guide and a
  reply that loses its connection, with suggestions that follow the last answer. It opens in the composer, or on its
  title on a touch screen. The Chat guide says how it's built. `@lede/chat` installs as small files, and its imports
  stay on `blocks/chat`.
- **Daybook's Work page shows 25 rows a page, not 50** ([#183](https://github.com/fairchild/lede-design/issues/183)).
  At 50 rows a browser agent's snapshot of the page passed 30,000 characters, more than some agents read in one go; at
  25 it is about half that. Only the demo changes: `DataTable`'s own page size is the app's choice, as before. The
  benchmarks' READMEs say how to sign them in with `CLAUDE_CODE_OAUTH_TOKEN` where the keychain isn't reachable.

### Removed

- **json-render's `prompt()`**, deprecated in 0.9.0 and due out in 0.10.0
  ([#182](https://github.com/fairchild/lede-design/issues/182)). Call `catalog.prompt({ mode })`, which gives the same
  text.
- **`useDataTable`'s `noun` option**, deprecated in 0.9.0 and due out in 0.10.0. The hook never read it. `DataTable`
  still takes `noun`.

### Fixed

- **Chat on a phone**: a tool call that asks no longer runs past the window's edge. A file's name in the person's bubble
  has the contrast its text needs, “This reply failed.” leaves once a retry succeeds, Stop no longer sends a draft, and
  taking a file off keeps focus in the composer.
- **Chat's Copy says “Copied” only when it copied**, where it said so even when the browser refused.
- **Corners are round on pages with no build step.** `lede.css` in 0.9.0 and 0.10.0 had three closing braces too many,
  so a browser dropped the rule after them, the one that sets `--radius-xl` to `--radius-xs`, and buttons, fields and
  cards had square corners. Apps that install Lede from the registry weren't affected.

## 0.10.0

Chat, a conversation block on the AI SDK's useChat() with a full-screen demo and the json-render chat built on it, a
copy button on code blocks, code for each Agent actions pattern, an icon pack, `maxViews` for server tables on
table-core 0.2.0, and fixes to server tables, InboxFlow, SegmentedControl and DataTable. The registry for this release
is `https://lede.cloudcompute.com/r/v0.10.0/{name}.json`.

### Added

- **Code blocks have a copy button.** CodeBlock shows one in the top corner of its code, while a pointer is over the
  block or a keyboard is in it, and always on a touch screen. It copies the text without ANSI codes, turns to a check and
  says "Copied", which a screen reader hears. Where a page may not write the clipboard, as in a sandboxed frame, it
  selects the code and names the keys that copy it. `copy={false}` leaves it out; `CopyButton` and `copyText` copy any
  other text. Chat replies' code gets it once the block finishes streaming, and the docs' code examples have it too. A
  page with no build step loads the new `lede-copy.js` (no React), or `lede.js`, and CodeBlock markup gets the same
  button; markup without either has none, rather than one that does nothing.
- **Chat** (experimental, `@lede/chat`): a conversation with an assistant and the composer under it. It takes what the
  AI SDK's `useChat()` returns, with no `ai` package of its own, and shows Markdown, reasoning, tool calls, approvals
  with Allow and Deny, files and sources as they stream. Send turns into Stop while a reply streams, a failed reply
  offers Try again, and each message has Copy, Retry or Edit. A new question moves to the top while its reply streams
  in below it, and Jump to latest comes back after the person scrolls away. `/blocks/chat` has a live demo and the code.
  Two new tokens size it: `layout-chat-bubble-max-width` and `layout-chat-field-max-height`.
- **Chat holds a message sent mid-reply** and sends it when the reply ends, with a line that says so and Escape to
  cancel it; `ask` sends a question from a link the same way. `renderAfter`, `failure`, `keepSuggestions` and
  `autoFocus` let a page add notes under a message, fail a reply with nothing to show and keep its suggestions. Stopped
  and failed replies keep their mark after the next question, Allow and Deny stay only on the latest reply, links in a
  reply are underlined, and Escape in the composer no longer leaves the page. A seeded simulated user walks the chat
  in `tests/chat-simulated-user.spec.ts` and checks it holds together after every step.
- **The json-render chat is built on Chat** (`integrations/json-render-chat`): its page draws each reply's screen
  through `renderPart`, its install adds `@lede/chat`, and a simulated user walks it too, screens and all.
- **An icon pack in `brand/`:** Lede's mark as SVGs and as PNGs from 32 to 1024px in light and dark, a square mark
  for avatars, and the release app's icon, Tag. `npm run brand` writes it with the favicon set, and
  `brand/README.md` says what each file is for.
- **An AgentChanges action can return a Promise.** Until it settles, the block is `aria-busy` and its actions are
  `aria-disabled` and do nothing, so a second press can't run the action twice. If the Promise rejects, the actions work
  again.
- **The Agent actions page has code for each pattern**, under each example, and it builds as `agent-actions.md` and
  is listed in `llms.txt`, so an agent building with Lede can read its rules.
- **A full-screen Chat demo** at `/blocks/chat/demo`: the chat fills the window under a header, as in an app that is
  only a chat, with attachments and suggestions that stay. The Chat guide and the Blocks page link to it, and the Blocks
  page now shows a live chat that already holds one exchange.
- **`useServerRows` takes `maxViews`**: how many views (a sort, filter and page size) keep their pages, counting the
  one on screen. The default is 20, and a view past that is fetched again when it comes back, where the cache kept every
  view before. `maxViews: Infinity` keeps them all. The store follows `@fairchild/table-core` 0.2.0.

### Fixed

- **InboxFlow keeps the reader's place when a message leaves from outside the flow**, such as an assistant's tool call
  or a sync from another device. If the row that had focus goes, focus moves to the next row, as it does after the
  flow's own Archive, rather than falling to the page.
- **An uncontrolled SegmentedControl whose options load after the first render checks the first one**, as it does when
  the options are there from the start. It's a default, not a choice, so `onValueChange` waits for the person.
- **"Select all" in a DataTable with no `total` counts its selection as a lower bound**, such as "20+ selected", since
  the rows past the page are unknown. It used to show the rows on the page as an exact count.
- **Chat's message actions reach the density's hit size.** A short one, such as Edit, was 40px wide in the touch
  density, under its 44px.
- **A server table with no total finds the end of its list in a few requests, without showing deleted rows**
  ([#17](https://github.com/fairchild/lede-design/issues/17)): after a link past the end, the walk back counts only
  pages fetched within `staleAfter`, and shows no stale page it passes through, as current or previous, until its new
  copy arrives. After a failed refresh, saved pages bound it until a fetch works again.

## 0.9.1-rc.1

A test prerelease of the release pipeline: the release app's current key and npm's trusted publishing, with no change to
the site. The registry for this release is `https://lede.cloudcompute.com/r/v0.9.1-rc.1/{name}.json`.

### Changed

- **`lede-design` on npm publishes with npm's trusted publishing.** Each release's Deploy run publishes the package
  with no stored token, and `docs/releasing.md` records the one-time npm setup, including the two settings that
  are easy to miss.

## 0.9.0

Agent actions (AgentChanges and AgentMark), Lede with no build step on npm and jsDelivr, flow callbacks as agent tools,
a screen benchmark, and the 0.9.0 review fixes across tables, shells, flows and the registry host. The registry for this
release is `https://lede.cloudcompute.com/r/v0.9.0/{name}.json`.

### Upgrading

- Pass `mode` to json-render's `catalog.prompt()`: `'inline'` for a chat, `'standalone'` for a spec alone. A call with no
  options used to mean `'standalone'`, and no longer type-checks.
- Read the catalog's members from `catalog` itself. `{ ...catalog }` is empty now.

### Added

- **AgentChanges and AgentMark (experimental)** show what an agent did or proposes, as the
  [Agent actions](https://lede.cloudcompute.com/agent-actions) page shows. AgentChanges is one line, such as “14
  archived by the assistant”, with its state in words, a Show changes button that opens the list and up to three
  actions, such as Undo, or Apply and Discard. A change not yet made draws a dashed edge, and an action can ask a person
  in an AlertDialog first. AgentMark marks a row or field an agent changed, with its old value.
  The [Agent actions demo](https://lede.cloudcompute.com/agent-actions/demo) walks through them: a scripted
  assistant tidies a small Daybook, and notes beside the screen say why each change looks as it does.
- **Lede with no build step, for plain HTML pages and Claude artifacts.** Each release publishes the npm package
  `lede-design`, so a page links `https://cdn.jsdelivr.net/npm/lede-design@<version>/lede.css`, and Lede's site serves
  the same files at `/r/v<version>/`. `lede.css` is every token, component and block; `lede-<look>.css` adds a look;
  `lede.js`, on the `react.js` and `react-dom.js` beside it, is every component as `window.Lede`; and `html.md` is the
  guide, with a page to start from, the rules and each component's markup. Claude artifacts may load from jsDelivr, so
  the links work there as they are. [Integrations](https://lede.cloudcompute.com/integrations#html) has lines to paste
  into Claude's instructions so it builds pages and artifacts with Lede. The markup gives each component's ids its own
  prefix, so markup copied from several components can share a page.
- **A screen benchmark**, `benchmarks/screen-agent/`: a fresh agent does a job in Daybook (Inbox, Work, Settings) with
  browser tools only, and the harness counts its tool calls, text read and cost and checks what the screen holds after.
  The first batch, on Haiku: 9 calls for the Inbox task, 12 for Settings and 29 for Work, whose 50-row page answers
  each action with a 35,000-character snapshot.
- **The `lede-design-system` skill ends with a checklist and offers to report Lede bugs.** "When you're done" lists
  the build, structure, token, overlay and four-theme checks, and asks for a report of the commands run, their exit
  codes and anything the docs got wrong. "When Lede has a bug" has the agent work around it, offer once to report it,
  search existing issues, and write a minimal reproduction, filed only when the person agrees.
- **AccentPicker takes a `label`**, which makes it its own named group, as SegmentedControl's does, and FormSection
  takes a `descriptionId` for the control in a `group={false}` section to read. Lede names a group once: fields by
  their FormSection's `legend`, and a control that is a group by its own `label`. The appearance and onboarding flows
  name Accent that way.
- **Blocks that say fixed words take a `labels` prop**, so a screen in another language can replace them, as in
  DataTable, WorkbenchShell and StepIndicator ([all of them](https://lede.cloudcompute.com/blocks)). Each takes a typed
  object of strings, with functions for the words built from a name or a count, and anything left out stays English.
  The English defaults are exported, such as `dataTableLabels`. Table's `SortButton` takes `describe` and ListRow takes
  `moreLabel` for the same reason.
- **WorkbenchShell takes `panel` and `onPanelChange`**, for the panel showing on a narrow screen, and each panel takes
  `open` and `onOpenChange`, so a parent can show main from a tree of buttons, open the end panel from outside, and
  follow what the switcher, toggles and dividers do.
- **AppShell and WorkbenchShell take a `mainId`**, for the `<main>` their skip link targets, so a page can hold two.
  **WorkbenchShell's `focusOnMount={false}`** leaves focus where it is when the shell mounts.
- **FormSection's `group={false}`** is for a section that holds one control already named as a group, such as a
  SegmentedControl: its legend shows, and the control alone announces it.
- **`useStackedPanes()` moves to `@lede/lede-utils`**, so WorkbenchShell no longer installs MasterDetail.
  `@lede/blocks/master-detail` still exports it.

- `integrations/flow-tools`: an experiment that offers InboxFlow's and AppearanceFlow's callbacks to an AI agent as
  tools, through WebMCP or the AI SDK, with a consequential gate, a notice that names the assistant and a benchmark
  against browser tools. Nothing installed from the registry changes.

### Fixed

- **Going Back to the Data table guide with its 500-row example takes about half as long**: the docs site's two
  `:has()` rules on every page's `.ld-flow` restyled the whole page on each change. Only the Work page has them now, and
  it marks a failed load with a `data-failure` attribute in place of one. Nothing installed from the registry changes.
- **WorkbenchShell's server markup shows main alone on a narrow screen**, as the first render after it does, rather
  than every panel side by side until the script runs.
- **WorkbenchShell's dividers follow the page's direction**: in a right-to-left page the start panel is on the right,
  its arrow keys and drag move it the way they point, and its toggle's icon is mirrored. A key held with Alt, Control
  or Command is left to the browser.
- **MasterDetail's detail scrolls on its own when it's taller than the window**, so it stays in view and its end can
  be reached without first scrolling to the end of the list.
- **Enter in a TextField inside a `<form noValidate>`, a Base UI Form's included, no longer runs the browser's checks**, which marked a field such
  as `type="email"` invalid with no message when the flow accepted it.
- **AppearanceFlow names Mode and Corners once each**, and `describeAppearance()` lists Reduced transparency and
  Compact controls when they're on.
- **The token build fails on a token shape it used to write wrongly**: a themed value keyed by a theme that doesn't
  exist, or with no value for the first, and a keyed value that names another token.
- **The daily-brief, onboarding, profile, settings and use-server-rows items no longer list `@lede/lede-utils`**, which
  they don't import. It still installs with the components they use.
- **DailyBriefFlow keeps cards that share a title apart.** ProfileFlow's `onSave` docs say a `value` that changed
  while the form was open is overwritten by the edits.

- **Archiving the open message in InboxFlow's Select mode keeps the reader's place**: focus lands on the next row's
  checkbox, not on the page's heading.
- **An empty InboxFlow says so once**: the header has no “All read · 0 messages” above “No messages”.
- **InboxFlow names an open message with an id of its own**, so a message id with a space no longer breaks the name.
  It also keeps the scroll places of the latest 50 opens, not every one.
- **OnboardingFlow hands over the name and email trimmed**, to `onComplete` and `onValueChange`, as it checked them.
  `productName` is optional.
- **A ListRow whose swipe is turned off while its actions are open closes**, so its next click is its own and it stays
  closed when the swipe returns. A disabled swipe action gives its `disabledReason` as its description, and revealed
  actions come after the row's own controls in tab order.
- **A root ThemeProvider that inherits its scheme or contrast follows its ancestor's `data-theme`** when a script
  sets, changes or removes it, not only on its next render.
- **ThemeProvider's `accent` takes 4- and 8-digit hex**, and picks the foreground from the opaque color. Its docs now
  say a nested provider sets Lede's tokens again, so `tokens` stop there.
- **Typing Enter in a field on a touch screen's keyboard leaves the input as touch**, so the next landing shows no
  focus ring.
- **DataTable's summary line names the page when it pages**: “Page 2 of 6 · 5 of 30 work items”. Next and Previous
  land there, so each page now reads differently.
- **DataTable's `sortBy` ignores a column that can't be sorted**, rather than announcing a sort the rows don't show.
- **A one-row page reads “The 1 work item on this page is selected.”**, not “All 1 work item … are selected.”
- **A sticky first column that isn't the row header stays part of a linked row's target.**
- **A Table.SortButton inside a HeaderCell that sets `sort` reads that sort**, so its “Sorted …” description and the
  header's `aria-sort` always agree, and the description now follows an `aria-describedby` of yours, not replaces it.
  `direction` is optional there.
- **Table's hover titles leave a row's own `title` alone**, and no longer reach the rows of a table nested in a cell.
- **A truncated Table cell shows its full text while anything in its row has keyboard focus**, as well as while the
  cell itself has focus, so a keyboard on a row's link reads every clipped cell in that row.
- **A Table scroll box keeps focus when it stops overflowing**: it stays a focusable region until focus leaves it.
- **A collapsible Table closed from outside while focus is in its rows** moves focus to the caption's button.
- **DataTable's cards show a field that has only a `cell`**, and leave out a field whose `cell` returns `null`, `''` or
  `false`, dot and all. That cell sits inside the card's link or button, so it holds phrasing content only.
  A view sorted by a column the cards' sort select doesn't offer reads as that sort, not “Not sorted”.
- **OnboardingFlow's Finish starts one save at a time, even when a controlled step leaves Review and comes back while
  it's on its way.** Back on Review it reads “Finishing…” until that save settles, and the save finishes the flow if the
  answers on Review are still the ones it carries. A save that settles on another step, or with answers changed since,
  still moves nothing, and a step change now starts its new run in the commit that makes it.
- **WorkbenchShell keeps the widths a person left in a squeezed window.** After stepping a divider in a window too
  narrow for both panels' widths, a reload in the same window, or a window a pixel wider, used to refit both panels from
  the widths asked for. `storageKey` now saves those widths with the room they were made in, a wider window grows
  each panel from them toward the width asked for, and collapsing or restoring a panel lets go of them.
- **A DataTable checkbox keeps focus while a new view loads.** The rows' and the page's checkboxes are `aria-disabled`
  there, and no longer `disabled`, so focus stays put and Space does nothing until the rows arrive. Checkbox takes
  `aria-disabled` this way anywhere: it looks disabled, keeps focus, runs neither `onClick` nor `onChange`, and still
  submits with its form.
- **A restored view with “all matching” selected announces no count from the view before.** While that view's rows
  are on their way, the selection bar reads “Counting…”, its live region says nothing new, and the notice under the
  table says “Counting selected items…”. SelectionBar takes `counting` for this, and its live region now says a count
  once it has held for a frame, and is empty while counting.
- **A refresh that fails again at once is announced again.** Refresh empties the saved-data notice for a painted frame
  before the retry's result, so screen readers hear the notice that comes back.
- **A download link in WorkbenchShell's left panel leaves that panel showing.** On a narrow screen, a click on a link
  there shows main only when the page follows it in this tab, and a link with `download` no longer counts.
- **Load more stays usable during a background refresh.** It reads “Loading…” and is `aria-disabled` only while a
  fetch it asked for is on its way.
- **GlassToolbar's and GlassBar's corners are concentric with their items' in every shape.** In `square`, and under
  a look whose capsules are rounded rectangles or square, a bar's corner is its items' plus its inset, and square items
  keep a square bar.
- **A Disclosure's trigger keeps square bottom corners until its panel has closed.** Its focus ring and pressed fill
  rounded as the panel started to close.
- **A new reply in InboxFlow leaves the other replies open or closed as they were**, including replies with the same
  sender and time, told apart by their preview.

### Deprecated

- **json-render's `prompt()`**: call `catalog.prompt({ mode })`, which gives the same text. Removed in 0.10.0.
- **`Table.Caption`.** Name a table with Table.Root's `caption`, which labels it and can collapse it.
- `useDataTable`'s `noun` option. The hook never read it, so it's optional now, and 0.10.0 removes it. `DataTable`
  still requires `noun`, so an options object typed `DataTableOptions` and spread into `DataTable` adds `noun` itself.

### Changed

- **The registry's host is cheaper to read and safer to publish to.** A release's items are kept at the edge once
  read, and a version that doesn't exist is remembered for a minute, so neither costs an R2 read each time. Media
  answers a `Range` request with that part, which video needs to seek. Every page, file and error carries
  `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`. The publisher lands a release's
  `registry.json` only if no other run did, deletes what an interrupted attempt left, takes the bucket from
  `R2_BUCKET`, and with `--prune` drops from `r/next` an item the build no longer has.
- **json-render's `catalog.prompt()` is Lede's prompt**, with Lede's rules and json-render's examples in this
  catalog's terms, and its `mode` has no default: `'inline'` for a chat, `'standalone'` for a spec alone. It used to be
  json-render's own, which left both out and defaulted to standalone. A call with no options now fails to type-check;
  pass the mode it relied on. It takes json-render's other options, and `customRules` come after Lede's. The catalog's
  other members are now inherited, so `{ ...catalog }` is empty: read them from `catalog`.
- `paging`'s reference says that in client mode a sort orders only the rows given, so a paged list sorts on the
  server.
- **Pull requests show how each look changed.** A new *Visual* workflow screenshots five pages under each look, in light
  and dark, on every push to `develop`, and on each pull request into it compares the same screenshots of the pull
  request's build, listing every difference in the run's summary with the before, after and diff images as an artifact.
  It reports without failing. Nothing in the registry changes.
- *Tag the release* cancels approval requests still waiting on a commit `main` already has, such as one left behind
  when a release merged by hand, so the reviewer only sees requests that still mean something.
- **Release and deploy credentials stay off feature branches.** The release app's key moves into the `release-app`
  and `release` environments, which admit only `main` and `develop`, and the preview deploys from a `preview`
  environment with its own Cloudflare token and no R2 keys. `scripts/repo-settings.sh` applies every setting in
  `docs/repo-settings.md` for an admin. Nothing in the registry changes.
- **The repo's settings are written down.** `docs/repo-settings.md` records what the branch rulesets, merge buttons,
  environments and secrets are meant to be, with the steps for an admin, and `.github/rulesets/` gains importable
  `develop`, `main` and `release-tags` rulesets. Pull requests get a template, and AGENTS.md says how a project thread
  lands a change. Nothing in the registry changes.

## 0.8.1

A fix for the accent picker under a look, and the first release checked by smoke tests on the preview before approval
and on production after the deploy. The registry for this release is
`https://lede.cloudcompute.com/r/v0.8.1/{name}.json`.

### Changed

- **Releases wait for the preview to pass smoke tests.** Each deploy of `develop` to the preview site now reads the site
  back with Playwright (`smoke/`): key pages render without errors, every registry item and `llms.txt` are served, and
  the Worker's 404s and Markdown answers hold, against the build it just deployed. *Approve the release* asks only
  once both CI and that smoke test have passed on the release's commit.
- **Production is checked after each release.** Once Deploy has put a release live, it runs the same smoke tests on
  lede.cloudcompute.com and compares screenshots of key pages with the ones the preview recorded for the released
  commit, so a release that comes up broken or looking different fails its run.

### Fixed

- **The accent picker no longer checks Blue under a look with no accent picked.** That look's own accent is the one
  showing, so the picker now checks none, and the Appearance summary says "Default accent". Picking a preset, Blue
  included, checks it and replaces the look's accent as before. Without a look nothing changes: Blue is checked. For
  this, `AccentPicker`'s `value` and `AppearancePrefs`' `accent` may be unset.

## 0.8.0

Looks ship: a whole visual style over the same components, set with <ThemeProvider look>. Skeuomorphic, Neo-brutalist
and Broadsheet come as @lede/look-* registry items and pass the same contrast, forced-colours and focus gates as Lede.
The registry for this release is `https://lede.cloudcompute.com/r/v0.8.0/{name}.json`.

### Upgrading

- Rename any `--look-*` token you set or read. The table under [0.8.0 › Changed](https://github.com/fairchild/lede-design/blob/main/CHANGELOG.md#080) has each new
  name.

### Added

- **Looks are a theme setting.** `<ThemeProvider look="brutal">` sets a look, and nested providers and their overlays
  inherit it. `look="lede"` turns it off, and plain HTML uses `data-look` on a theme root. Each look's values live in
  `looks` in `tokens/tokens.json` (`all`, `light`, `dark`, optional `light-hc` and `dark-hc`). The token build writes
  them as `[data-theme][data-look]` blocks, like the shape and density axes, and fails a look that names a token no
  family has. A look's colors, shadows and ground texture apply in the standard themes only, so high contrast keeps
  Lede's -hc palette. Its corners, type, edges and depth apply in all four. A look sets `primary` for its accent, and an
  accent a person picks still replaces it. A nested provider with another look or none gets none of this look's tokens,
  and starts from Lede's values, its own shape and density included unless it sets them. Inside a look, `look="lede"`
  writes `data-look="lede"` to mark that root, and providers further in inherit from it as usual. The looks are on the docs
  site and in the registry (below). The few rules no token reaches yet sit in an `@scope` per look that stops at a
  theme root with another look or none, so they don't leak either.

- **Every look passes the gates Lede does.** The contrast gate measures each look's colors over every pair, theme and
  accent, so a look that sets a color below its floor fails the build. The forced-colours walk runs under each look on
  Components and the inbox, and each look's controls show a focus ring in light and dark-hc. To pass, the looks' status
  colors, muted text and input edges moved a step darker in light and lighter in dark, Skeuo and Broadsheet tune the
  accent presets that fell short on their grounds, and the Switch knob's edge is dark under Skeuo dark and Brutal dark.

- **Design pass on the looks.** Skeuomorphic gets the most: a lit sidebar panel, glossy unread marks and avatars, the
  open row pressed in as a well, a stronger card edge and a softer knob highlight in dark. These stay out of high
  contrast, which keeps its own edges. Neo-brutalist fills the open row with its selection colour instead of marking it
  only in bold. Broadsheet sets tables on the page, with no panel behind them and a rule under the header.

- **Looks ship in the registry**, as experimental items: `@lede/look-skeuo`, `@lede/look-brutal` and
  `@lede/look-broadsheet`. Each brings `styles/lede/looks/<id>.css`, which imports the look's tokens (written by the
  token build) and its faces from Fontsource, pinned, and holds the few rules no token reaches. Import it after Lede's
  `index.css` and set `<ThemeProvider look>`. Those rules pass the literal gate, under two entries for a look's
  ornament. The docs site links Looks from its sidebar foot, and `/looks` says how to install one.

- Each push to `develop` deploys the site to the preview host that the repo variable `PREVIEW_HOST` names
  (lede-preview.cloudcompute.com), as its own Worker, `lede-design-preview`. CONTRIBUTING.md's *Preview develop* says
  how to set it up; without the variable nothing runs.

### Changed

- **Breaking:** the `look` token family is gone. Its tokens are now in the families they belong to, under new names:

  | Was | Now |
  | --- | --- |
  | `--look-hairline` | `--stroke-hairline` |
  | `--look-control-edge` | `--stroke-input` |
  | `--look-surface-edge` | `--edge-surface` |
  | `--look-control-shadow` | `--depth-control` |
  | `--look-well` | `--depth-well` |
  | `--look-press-shadow` | `--depth-pressed` |
  | `--look-control-sheen` | `--sheen-control` |
  | `--look-press` | `--press-transform` |
  | `--look-texture` | `--texture-ground` |
  | `--look-ui-font` | `--font-ui` |
  | `--look-label-case` | `--case-label` |
  | `--look-label-tracking` | `--tracking-label` |
  | `--look-button-case` | `--case-button` |
  | `--look-title-case` | `--case-title` |

  The edge, depth, sheen, press and texture tokens are the new `slot` family. The face, case and tracking tokens are
  the new `lettering` family. Each default still draws Lede as before.
- A token whose default names another token, `--font-ui` and `--press-transform`, is no longer declared. Components
  read it with its default as the fallback, such as `var(--font-ui, var(--font-sans))`. So a `--font-sans` or
  `--scale-pressed` that a nested ThemeProvider sets now reaches the Buttons, labels and left-bar links inside it, and
  a value set for the token itself still reaches providers nested below. Foundations shows such a default as CSS,
  `var(--font-sans)`, not `{font-sans}`.
- On the docs site, a look now sits on the root ThemeProvider instead of `<html>`. In -hc themes it keeps its corners,
  type and edges, where before some of them dropped back to Lede's. `src/styles/looks.css` holds only the rules no
  token reaches.
- High-contrast separators draw at `--stroke-hairline` when it's thicker than 1px, so a look's heavier rules stay
  heavy in -hc. A FormSection's body takes `--edge-surface` like the other surfaces do.
- The deploy workflow publishes the registries to R2 with an R2 API token limited to the `lede-design` bucket
  (`R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` in the `cloudflare` environment), through R2's S3 API, so
  `CLOUDFLARE_API_TOKEN` no longer needs account-wide R2 access. `scripts/publish-r2.mjs --remote` reads those keys;
  `--local` still goes through wrangler. `docs/releasing.md`'s *Cloudflare credentials* says how to set it up. Each
  push to `develop` checks those keys by writing `ci/credentials-check`, so a bad R2 token shows up before a release.

## 0.7.2

Shareable docs views: the look, the appearance and each page's chosen example live in the URL, so a link opens the same
screen anywhere. Releases are now approved by Michael. No component or registry changes. The registry for this release
is `https://lede.cloudcompute.com/r/v0.7.2/{name}.json`.

### Added

- The docs site's and Daybook's views are shareable by URL, which is the only place view state lives. The look
  (`?look=brutal`) and the appearance (`scheme`, `contrast=high`, `accent`, `shape`, `density=compact`, `glass=solid`,
  ThemeProvider's own prop names) follow the reader from page to page through `RouterLink`, and Overview's example
  (`?example=workbench`) and the data table guide's examples (`?table-state=error`, `rows=500`) stay on their page. A
  value at its default stays out of the URL, an unknown one reads as the default, and a change adds no Back step.
  `src/view-params.ts` holds the helpers.

### Changed

- A release is approved by Michael (`fairchild`), the `release` environment's required reviewer, in place of
  Bertram, so the agents that prepare a release don't approve it. `docs/releasing.md`, `AGENTS.md` and the release
  workflows' comments name him.
- *Approve the release* starts only when CI finishes on `develop`, so the Actions list no longer fills with skipped
  runs from other branches. It takes effect once the next release brings the workflow to `main`.
- `scripts/prepare-release.mjs` wraps the release summary in CHANGELOG.md at 120 columns, and a `$` in the summary
  stays as written.
- ThemeProvider: an unset `glass` inherits the nearest provider's, as `scheme`, `contrast`, `accent`, `shape` and
  `density` do, and is `'regular'` at the root. A provider inside a `glass="solid"` one draws solid glass unless it sets
  `glass="regular"`.
- Lede's CSS needs container style queries on custom properties: Chrome and Edge 111, Safari 18 and Firefox 151 or
  later. In an older browser, `dark:` utilities, high contrast edges and solid glass don't draw.

### Fixed

- A nested ThemeProvider is its own theme root. Inside a light provider in a dark one, `dark:` utilities no longer
  match. Inside a `contrast="standard"` provider in a high contrast one, Lede's high contrast edges no longer draw, and
  inside a `glass="regular"` provider in a solid one, glass is translucent again. A project that relied on a dark
  ancestor reaching `dark:` utilities inside a light provider sets `scheme="dark"` on that provider, or moves those
  elements out of it.
- Motion tokens set through a ThemeProvider's `tokens`, such as `duration-standard`, reach the components inside it,
  and reduced motion still wins over them. `--ld-dur`, `--ld-dur-quick`, `--ld-ease` and `--ld-spring` resolve again on
  every theme root, so a project that set one of them on `:root` sets the motion token instead.

### Removed

- The site no longer stores the look (`lede:look`) or the appearance (`lede:appearance`) in `localStorage`. A bare URL
  shows the defaults, which follow the system's light or dark mode and Increase contrast.

## 0.7.1

Release housekeeping: a ruleset file keeps develop and main from being deleted, and the README links the release guide. No component changes. The registry for this release is `https://lede.cloudcompute.com/r/v0.7.1/{name}.json`.

### Changed

- `.github/rulesets/protect-release-branches.json` keeps `develop` and `main` from being deleted when a pull request
  merges; `docs/releasing.md` says how to import it.
- The README's links name `docs/releasing.md`, which says how a release goes from `develop` to lede.cloudcompute.com.

## 0.7.0

Looks: a `look` token family lets a theme change edges, depth, sheen, the pressed state and letter case without
restyling components, and the docs site's Looks page shows three looks over the same components. It adds AlertDialog,
CodeBlock, Page and Stack, ListRow details, a stability label on every registry item, live components in the design
system on claude.ai, and a docs benchmark. The registry for this release is
`https://lede.cloudcompute.com/r/v0.7.0/{name}.json`.

### Added

- Looks: a `look` token family lets a theme change what color, size and type don't reach. `look-hairline` and
  `look-control-edge` set the widths of separators and field edges, `look-surface-edge`, `look-control-shadow`,
  `look-control-sheen`, `look-well`, `look-press` and `look-press-shadow` set edges, depth, sheen and the pressed
  state, `look-ui-font` the interface's own face, `look-label-case`, `look-label-tracking`, `look-button-case` and
  `look-title-case` its letter case, and `look-texture` the ground. Each default draws Lede as it was, so nothing
  changes until a theme sets one. Button's fills set `background-color`, so a sheen stays on hover and on a critical
  Button. The docs site's new Looks page shows three looks over the same components (Skeuomorphic, Neo-brutalist and
  Broadsheet) and says how to make one; `?look=brutal` picks one on any page of the site. The three looks are the
  site's own, in `src/styles/looks.css`, and don't install. `tests/looks.spec.ts` runs axe on five pages in each look
  and theme, checks that high contrast keeps Lede's -hc colors under a look, and that a phone at 200% text is no wider.
- The design system on claude.ai runs Lede's real components. `components/bundle.js` assigns every registry export to
  `window.Lede`, and the system carries React 19 in `components/lib/`, so a canvas or an HTML artifact mounts Lede's
  components instead of copying their markup, and each card's preview is the component, working. Its README says how.
- The design system has a card for every registry item with a docs sample, the hero flows first. New samples for
  AppShell, WorkbenchShell, useServerRows and SpecView give those items theirs, and MasterDetail's shows SelectionBar.
  The Blocks page shows the code for AppShell, WorkbenchShell and useServerRows, and the Integrations page SpecView's.
  The README covers the theme and the shared utilities, which draw nothing.
- `docs/claude-design-system.md`: why each claude.ai account publishes its own Lede design system, and how.
  `npm run design-system -- --url <link>` builds it for that artifact, and `npm run design-system:check` loads every
  preview as the design system page does and fails on an error, a request outside the system or taken focus.
- `benchmarks/docs-agent/`: a harness that gives a fresh Claude Code agent a new Vite app and a task, with built docs
  as its only source, served from `llms.txt`. There are four tasks (an inbox, preferences, a server table and a status
  page, which is held out), each with fixed data and its own checks. A run's score is the share of scripted checks
  that pass: the task's behaviour on desktop and phone, axe in light, dark, phone and after the task's steps, a gutter
  and no sideways scroll, and source checks that it uses Lede without hard-coded colors or clickable `div`s. A blind
  Sonnet grader scores the screenshots against a fixed rubric beside it, never as part of it. It records tool calls,
  docs read, 404s, cost, time and the effort Claude Code applied, and appends each task's medians to `results.md`. A
  run that reads Lede's checkout is marked contaminated and left out. It defaults to Haiku, three runs a task, and
  isn't part of CI, since every run costs money. The README has the fairness and overfitting rules.
- Each registry item says how settled it is, in `meta.stability`: `experimental` for SearchField, StatusText,
  StatusList, CodeBlock, AlertDialog, Page and SpecView, and `stable` for the rest. A reference page's front matter
  and an experimental item's page and `llms.txt` line say so. The rule is in `CONTRIBUTING.md`.
- AlertDialog, `@lede/alert-dialog`: a modal that asks before an action, on Base UI AlertDialog, with Cancel and a
  confirm Button. Focus opens on the confirm button, or on Cancel when `tone` is `"critical"`, and returns to the
  control that opened it. Escape cancels, and PageHeader's `backOnEscape` waits for it to close. New tokens:
  `z-dialog` and `layout-dialog-max-width`.
- Page and Stack, `@lede/page`: Page is a page's box for an app without AppShell, with a gutter, a widest width
  (`"flow"`, `"narrow"` or `"full"`) and even space between its sections. Stack puts its children one under another
  with one gap, `"sm"`, `"md"` or `"lg"`, and their own top and bottom margins give way to it.
- PageHeader takes `leadingLink`, such as `{ href: '/', label: 'Home' }`: the picture in `leading` becomes a link
  named by the label, at least a hit target in size, such as an app's mark that goes home.
- ListRow takes `details`: content the row opens under itself, in the same list item, such as a run's log. The row
  becomes a `<button aria-expanded>` with a chevron that turns down while they show, find-in-page opens a row whose
  details hold the text, and `open`, `defaultOpen` and `onOpenChange` control it.
- CodeBlock, `@lede/code-block`: code or a log in a `<figure>` with an optional caption, in the mono type on
  `muted`. It grows to `layout-code-max-height` and then scrolls, as a named region a keyboard can scroll. `ansi`
  reads a terminal's escape codes, showing the eight colors as the tokens in `ANSI_TOKENS` so every app's logs agree,
  and `follow` keeps a streaming log's end in view until the reader scrolls up. `parseAnsi` is exported too.
- `tests/agent-names.spec.ts` fails when two visible controls of one role in the same region of a Daybook screen share
  a name, so a screen reader user or an agent can pick each one. Every screen passes today. The rule is in
  `CONTRIBUTING.md` and on the Decisions page.
- `docs/releasing.md` says how a release goes from merged pull requests to lede.cloudcompute.com: the release pull
  request, the tag only an admin can push, the `develop` branch every pull request now targets, how to check the release is live and what to do when a step fails.
- Each hero flow's reference page has an example of a whole screen: the flow in `Page`, since a flow brings no gutter
  of its own. Install step 4 says `LinkProvider` comes with `@lede/lede-utils`, so there's no `@lede/link` to add.
  The docs benchmark found both: agents asked the registry for `@lede/link`, and three of six screens built on a flow
  had no gutter.

### Changed

- A release takes one click from a maintainer: *Approve and deploy* in the `release` environment. *Prepare a release*
  (from the Actions tab, or `scripts/prepare-release.mjs`) commits the version bump and CHANGELOG heading to `develop`;
  *Open the release pull request* opens `develop` → `main`; when CI passes, *Approve the release* asks for approval
  and merges; and *Tag the release* creates `vX.Y.Z` once `check` passes on `main`, which runs Deploy. A release GitHub
  App does the commits, the merge and the tag; `docs/releasing.md` says how to set it and the environment up, and
  without them each step is done by hand as before.
- The Integrations page, `llms.txt` and the `lede-design-system` skill name the maintainers' design system on
  claude.ai as theirs, which opens only for people it's shared with, and point everyone else to publishing their own.

### Fixed

- DataTable on a phone, or in any box narrower than `narrowBelow` with `narrow="scroll"`, no longer splits words such
  as "Degraded" or cuts short names to "web-sf…". When any column has no `width`, columns fit their content there (a
  `width` is a minimum), cells wrap only between words, and the table scrolls sideways once that doesn't fit. A
  `truncate` column keeps to one line, up to half the table's width (new token: `layout-table-truncate-max-width`).
  Wider boxes, and narrow tables whose every column has a `width`, keep the fixed layout. Table.Columns
  writes its summed minimum as `--ld-table-min-w`, which `.ld-table` reads as its `min-width`.

- `npx shadcn@latest add @lede/theme-provider @lede/list`, the README's install, no longer prints "Docs for
  ThemeProvider" twice. The shadcn CLI prints an item's line twice when it's named and is also another named item's
  dependency, so `theme-provider` prints no line; its page still installs, and the guide's line points at the list
  that names it.
- Claude review no longer fails every pull request when the Console refuses its sign-in. It checks the sign-in
  first, and when that's refused it prints the Console's answer and the token's subject, warns and skips the review.

## 0.6.0

Docs travel with the code: each registry item installs its reference page in `components/lede/docs/`, and each
release is mirrored on GitHub for sandboxes that can't reach the site. It adds StatusText, SearchField and StatusList, and
the docs' Overview opens on a live example. The registry for this release is
`https://lede.cloudcompute.com/r/v0.6.0/{name}.json`.

### Added

- Each release's registry is copied to the `registry` branch of the repo, so a sandbox that can reach GitHub but not
  lede.cloudcompute.com installs from
  `https://raw.githubusercontent.com/fairchild/lede-design/registry/r/v<version>/{name}.json`. The copy is byte for
  byte, made once Deploy has published the release, and never changes after.
- Each registry item installs its docs: its reference page lands at `components/lede/docs/<item>.md`, and `lede-theme`
  adds `components/lede/docs/README.md`, which lists every item of the release and holds the README's setup
  sections. A project that can't reach the docs site, such as an agent's sandbox, has the docs for the release it
  installed. The CLI prints where each item's page landed.
- `AGENTS.md` holds the repo's notes for coding agents, so agents other than Claude Code find them. `CLAUDE.md` is now
  one line that imports it.
- The README shows how to install the `lede-design-system` skill for Claude Code, from the release's tag, and
  `llms.txt` links the skill at the release's tag in place of `main`, so an agent reads the rules for the version it
  installs.
- StatusList, `@lede/status-list`: a block for a "needs attention" list. It takes items with a tone and a status in
  words, lists them worst first with their status as StatusText and two-line subtitles, and shows "Nothing needs a
  look." (or your `empty`) when there are none.
- The docs' Overview opens on a live example in place of the grid of count cards: Daybook's inbox, the three-panel
  workbench with its chat or the daily brief, chosen with a segmented control and shown wide or narrow. A short list
  of links with one line each takes the cards' place below it, and Install now comes before Principles.
- Overview's Use with an agent section holds a prompt to paste into a coding agent, with a Copy prompt button. It's written
  from the README's install steps and Limits, pins this release and asks the agent to leave a note in `AGENTS.md`
  or `CLAUDE.md` on where Lede's docs are. https://lede.cloudcompute.com/overview.md has it too.
- Choose a part, at https://lede.cloudcompute.com/choose: what you're building, and the component, block or flow that
  does it, each linked to its example.
- Each docs page names its Markdown version in a `<link rel="alternate" type="text/markdown">`, and a request for a
  docs route whose `Accept` header ranks `text/markdown` at least as high as `text/html` gets that Markdown.
- The README has a components.json section: the fields the shadcn CLI needs for Lede, in a file you can write by hand
  where `shadcn init` can't reach ui.shadcn.com, such as in a sandbox. `"baseColor": ""` keeps `add` from downloading
  too. It also says that Lede doesn't use the `ui`, `lib` and `hooks` aliases.
- The README has a Tailwind and Lede's classes section: Lede needs Tailwind v4 and leaves a page's layout to it. Use
  the token color names, such as `text-muted-foreground`, and Lede's type classes, such as `text-footnote`, in place
  of Tailwind's palette and `text-sm`.
- MasterDetail takes `stickyList`: on wide screens the list pane stays in view and scrolls on its own, and the page
  scrolls the detail, for a long list beside a long detail.
- ListRow takes `subtitleLines`: `2` clamps the subtitle to two lines and `'all'` shows every line, where the default
  is one line that ends in an ellipsis.
- ListGroup takes `empty`, shown in place of the rows when there are none, such as "No hosts match" under a filter.
- StatusText, `@lede/status-text`: a status word colored by its tone (`neutral`, `positive`, `caution` or
  `critical`), with a dot, at the size of the text around it. Put it in a ListRow's `value` or `subtitle`, a table
  cell or a sentence, as in `value={<StatusText tone="critical">Failed</StatusText>}`.
- SearchField, `@lede/search-field`: an `<input type="search">` with a visually hidden label and a clear button, for
  filtering a list. Escape clears its text and keeps focus; on an empty field it goes on to the screen, so PageHeader's
  `backOnEscape` backs out.
- The README's install section has "Start from a new Vite app": the commands and file edits that set up Tailwind v4,
  the `@/*` alias and a `components.json` in an app made with create-vite, run as written.
  https://lede.cloudcompute.com/overview.md shows it too.
- A registry item's reference page shows each type it names from another item, under the props table that uses it
  and under its declarations: a short type written out, such as `Noun` on DataTable's page, and a long one linked to
  the page that declares it. `llms-full.txt` has the props tables' lists too.
- A reference page says which attributes a component takes beyond its props table: ThemeProvider's says it also takes
  the attributes of `<div>`, such as `className`, and the `render` prop of Base UI's `useRender`.
- Checkbox's props table lists `className`, `style` and `hidden`, and TextField's lists `className`, each with the
  wrapper it goes on. Checkbox puts them on its wrapper `<span>` and TextField on its wrapper `<div>`, as before.
- When a reference page's install command adds an item only for its example, such as `@lede/button` on PageHeader's
  page, the page says so.
- `llms.txt` has a "Start here" section above Docs: which file answers which task (install, choose a part, lay out a
  page, use one item, change a token), with each file's size in kilobytes and the range of the reference pages, so a
  reader can tell what fits before it fetches. It says when `llms-full.txt` is worth its size.

### Changed

- The `ld-status` classes live in the components' stylesheet and carry no margin or size of their own, so they fit
  any text. SummaryCard and DataTable keep their status at the footnote size.
- Step 1 of the install steps adds `@lede/theme-provider` and `@lede/list`, the items step 3 imports, where it added
  a data table and two hero flows. It links `llms.txt` for the name and import line of every item.

### Fixed

- `llms.txt` and `llms-full.txt` are served as `text/plain; charset=utf-8`, so their curly quotes read correctly.

## 0.5.3

The docs site reads without JavaScript: every page links `llms.txt`, and each docs page and registry item has a
Markdown version. Lede has a design system on claude.ai. The registry's files are the same as in 0.5.2, and the registry
for this release is `https://lede.cloudcompute.com/r/v0.5.3/{name}.json`.

### Added

- Lede has a design system on claude.ai, https://claude.ai/artifact/Cw9GgaD1zxRk9ewxGMHv4x, that Claude reads to build
  with Lede in a chat artifact, a design canvas, a deck or Claude Code. It holds the tokens, the whole stylesheet in one
  file and a card for each component: its props, read from the source with their doc comments, every variant and state
  rendered with its HTML, its accessibility, its React sample and the HTML that sample renders. `npm run design-system`
  builds it from this repo.
- The Integrations page has a Claude section that links the design system and a canvas of Lede's foundations and
  components, and shows how an HTML artifact copies Lede's stylesheet. `llms.txt` and the `lede-design-system` skill
  link them too.
- Every page of the docs site, fetched without JavaScript, says what Lede is and links
  https://lede.cloudcompute.com/llms.txt, the registry index and the repo. A browser with scripts off shows the same
  text. The docs footer and the README link `llms.txt` too.
- `llms.txt` names the registry indexes and what they return, and links the README's Limits, the
  `lede-design-system` skill and the json-render chat recipe as Markdown files.
- Each docs page has a Markdown version at its address plus `.md`, such as
  https://lede.cloudcompute.com/components.md, built from the page the site renders, with each token's values and each
  item's import line. The home page's is `/overview.md`, with the README's requirements, install steps and limits. Each
  registry item has a reference page, such as https://lede.cloudcompute.com/reference/list.md: its install command,
  import line, what each file exports, props, example and types. The files are served as `text/plain` and form an Open
  Knowledge Format v0.2 bundle: each opens with YAML front matter (`type`, `title`, `description`, `resource`), and
  `/index.md` and `/reference/index.md` list them. https://lede.cloudcompute.com/llms-full.txt holds the pages and
  reference pages in one file, without the types, the front matter or the indexes.
- `llms.txt` is built with them: it names this version and links each docs page's Markdown version and each item's
  reference page with its import line.

### Changed

- The site answers 404 for a file it doesn't have, such as `/reference/nope.md`, where it used to answer with the docs
  page. Paths without a file extension still open the docs. A 404 under `/r/` names the registry index.

## 0.5.2

Fixes from the reviews of SpecView: fields are checked right before each action, `check` reads bindings and a row
waits for the View it opens. PageHeader takes a level 3 title and a back that acts in place. The registry for this
release is `https://lede.cloudcompute.com/r/v0.5.2/{name}.json`.

### Changed

- PageHeader's `headingLevel` takes 3, which draws a smaller title, for a header under another heading of the page.
  Its `back` takes `{ label, onSelect }` for a back that acts in place, drawn as a button, beside `{ href, label }`.
  `onSelect` decides where focus returns.
- In `json-render`, every event of every element runs its actions in order, and right before each one the fields its
  params read are checked, so an earlier action that empties a field holds back the submit that reads it, one that
  fills it lets the submit run, and a Switch's change is checked as a press is. Actions before a held one resolve their
  params against their repeat item, as json-render's own run does.
- `check` reads each element's bindings: an event its type doesn't emit, an action the catalog doesn't have, params
  its schema rejects, and a slot or `$computed` function the catalog doesn't name. A prop the catalog doesn't have is
  an issue whatever its value. Before, one bound to an expression made `check` throw.
- A row whose press opens a detail View acts, and shows its chevron, once that View has arrived, so a press while the
  reply streams no longer blanks the screen. A press that hides every control leaves focus on the screen.
- `SpecView` takes `fallback`, drawn for a type the registry doesn't have. Its `handlers` are typed from each action's
  schema and read through a ref, so an inline object is fine, and one that returns a promise holds the actions after
  it until it settles. The registry draws every header with PageHeader.

### Removed

- `registry.tsx` in `json-render` no longer exports `actions`, `ActionEvent` or `handlers`, the action log of the
  repo's json-render page, which now builds its own from `SpecView`'s `handlers`. They weren't documented.

### Fixed

- `integrations/json-render-chat`: a message sent while a reply streams waits for that reply and says so, and a
  failed reply keeps its mark after the next question and stays out of what the model reads. `handleChat` counts a
  body's bytes as it streams in and answers 400 to a system message, a turn left with nothing to read and a reply
  whose screen can't be written back, where it answered 500 or passed the error to the model.
- `integrations/json-render-chat-plain`: a message sent while a reply streams waits for that reply, as in the Lede chat.

## 0.5.1

The docs site has an Integrations page, linked from Overview. The registry for this release is
`https://lede.cloudcompute.com/r/v0.5.1/{name}.json`.

### Added

- The docs site has an Integrations page, reached from Overview's Explore section. It shows how to install SpecView,
  draws a spec with it on the page and links to the three example apps in `integrations/`.

## 0.5.0

SpecView lets a model's reply be a Lede screen, and `Table.Row` drops the `linked` prop deprecated in 0.4.0. The
registry for this release is `https://lede.cloudcompute.com/r/v0.5.0/{name}.json`.

### Upgrading

- Delete `linked` from each `Table.Row`. A row that holds a `Table.RowLink` is linked on its own.

### Added

- `json-render`, titled SpecView, lets a model's reply be a Lede screen. It installs a json-render catalog of 13 Lede
  components, `prompt()`, which gives a model json-render's prompt in this catalog's terms with Lede's `rules`, a
  registry that draws each component, `catalog-fit` for the typecheck, `check` for a spec's props, `specFromParts` and
  `SpecView`. `functions` holds `scale`, `remaining` and `sum`, for values a spec works out with `$computed`. An
  action that reads a field failing its browser check doesn't run: each such field shows its `error`, a plain string,
  until its value passes, and focus moves to the first. Enter in a one-line TextField runs its
  actions, a number field keeps a number in state and takes decimals unless `step` says otherwise, a TextField takes
  `type: "date"`, `pattern`, `minLength` and `maxLength` and a SegmentedControl or Checkbox in a spec can be required
  and show an error. `SpecView` takes input while a spec streams and keeps what the person changed, reports the
  screen's state through `onStateChange` and an action held back, with the error each field shows, through
  `onActionHeld`, moves focus on when a press hides the control that made it and warns in development when Lede's CSS
  isn't loaded. It needs `@json-render/core` and `@json-render/react` at exactly 0.22.0.
  A row or a Button opens an item in place: Screen's children are Views, a press sets the state path they read, and a
  detail's PageHeader takes `back`, whose button, or Escape while focus is in that screen, shows the list again. The
  detail's title takes focus, Back returns it to the row that opened the detail, and a row shows a chevron only when
  its press is bound; `check` flags a row whose press opens no View.
  `integrations/json-render-chat` uses it in an AI SDK chat, with a guide around the chat: Try it, where each reply
  shows how it was made, How it works and Build it, which draw the example's README.
- `ld-checkbox-field` on a `<label>` that holds a Checkbox keeps a long label in a column beside the box, with the
  default cursor while the Checkbox is disabled.
- EmptyState's `headingLevel` takes 4.
- A PageHeader inside a flow's stack drops its bottom margin, so the space under it stays one step when an
  inline-level control, such as a SegmentedControl, comes next.

### Changed

- Docs site: the sidebar's footer, and the page foot that holds it on narrow screens, links to GitHub, with its mark,
  and the version. The demo app and Decisions are reached from Overview.

### Removed

- Table: `Table.Row` no longer takes `linked`, deprecated in 0.4.0. A row that holds a `Table.RowLink` is linked on
  its own, so drop the prop.

### Fixed

- ListRow: after an action that keeps its row, a click that focuses nothing lets the row's saved place go, as a click
  on a focusable element already did. Safari on macOS doesn't focus a button on click, so a button there that later
  removed the row moved focus to the row beside it.

## 0.4.0

First public release. Lede is a design system for React, installed from its shadcn registry at
`https://lede.cloudcompute.com/r/v0.4.0/{name}.json`.

- 12 components, each a native element where HTML has one, with Base UI for the interactions HTML can't do.
- 12 blocks, the larger parts of a screen, among them DataTable and the page layouts AppShell and WorkbenchShell.
- 5 hero flows, whole screens built from blocks that take data, hrefs and callbacks from your app.
- Tokens for color in four themes (`light`, `dark`, `light-hc` and `dark-hc`), type, spacing, radius, motion and more.

### Fixed before release

- useServerRows: a page whose `nextCursor` is `null` ends the list and settles the count at the rows through it,
  whatever the page's length. A `fetchCount` answer below the rows held from the first row on reads as a lower bound
  of those rows, so Load more and Next stay offered.
- useServerRows: the first render, and a server render, show the table loading until the first rows arrive. They
  showed the empty state.
- The registry's error responses (404, 412, 503 and 405) carry `access-control-allow-origin: *` like its JSON does, so a
  page fetching an item can read why it failed. An `OPTIONS` request under `/r/` answers the CORS preflight.
- Files under `/media/` are typed by their extension alone and sent with `content-security-policy: sandbox` and
  `nosniff`, so a file can't run as a page on the site's origin.
- ListRow: a row with `href` runs its `onClick` too. A row action that removes its row keeps the reader's place: focus
  moves to the next row, else the one before, else the group's heading, else the next visible control in reading
  order. A parent that moves focus itself in a layout effect, as InboxFlow does, keeps its choice, and an action that
  takes the whole group away, such as a navigation, leaves focus to the parent. A swipe action that leaves its row in place
  moves focus to the row as the actions close.
- MasterDetail: a `detail` of `false`, `true`, `''` or `0` counts as nothing selected, so `selected && <Message />`
  works. When the panes swap on a narrow screen, focus moves to the detail's first heading as it opens and back to the
  row that opened it as it closes.
- WorkbenchShell: a shell too narrow for its main pane, with both panels collapsed, draws them at 0 wide where it
  drew `NaN`.
- ThemeProvider: its doc comment and the README's Limits say that stock shadcn `dark:` utilities, high contrast and
  `glass="solid"` reach a light provider nested in a dark one, as shadcn's own `.dark` class does.
- DataTable's Try again moves focus to the summary line after the retry's state is in, so the summary has its text
  when focus arrives. The narrow-layout sample on the docs page now compiles: it passes `noun`, and its columns fill
  the card slots its comment describes.
- Table: a development build warns when a collapsible table's caption or summary renders an element that isn't
  phrasing content, or an interactive one such as a link, a label, a control or an iframe, since both sit inside the
  toggle button. Phrasing content such as `<abbr>`, `<em>` and `<span lang>`
  doesn't warn. The types are unchanged.
- Table: a development build warns when `collapsible.open` switches between controlled and uncontrolled.
- Table: the collapsible caption's corners match the table's box, and in the high-contrast themes the box's edge runs
  unbroken past the sticky header.
- A Button whose label wraps is a rounded rectangle, with corners of `--radius-xl` or more. A one-line Button is
  still a capsule and an icon-only one a circle, at every size, shape, density and text size.
- A GlassToolbarButton whose label wraps keeps the curve of one line, so it stays concentric with the toolbar.
- A card Disclosure's focus ring and pressed fill follow the card's corners: all four while it's closed and the top two
  while it's open. A plain Disclosure stays square.
- A SegmentedControl whose value matches no option shows no thumb, since no radio is checked. This covers a controlled
  `''`, a misspelled `defaultValue` and options that arrive after the first render. Choosing an option shows the thumb
  on it.
- OnboardingFlow's `onComplete` may return a promise. While it's pending, Finish shows “Finishing…” and can't fire
  again. It resolves to the done step, and a rejection stays on Review with an inline error. A `void` return still
  moves on at once, and Finish fires once until the step changes.
- OnboardingFlow: a controlled `step` past Account with no valid account waits for Continue, so the keystroke that
  makes the account valid no longer switches steps under the cursor.
- ProfileFlow and OnboardingFlow: a field with an error checks itself again on each change, so the error leaves once
  the value is fixed. A failed submit makes the field invalid before focus reaches it, so the move reads the error.
  When focus was already on that field the errors are announced instead, so a screen reader says them once.
- OnboardingFlow: an `onComplete` that throws as Finish is pressed shows its error on Review, and Finish works again.
  A save that settles after the step changed, such as by the browser's Back, no longer moves to the done step.
- DataTable: the `rowActions` doc says it's called during render for every row, so it should be cheap.
- TextField takes a `ref` to its `<input>` or `<textarea>`.
- An invalid TextField shows the focus ring outside its red edge when focused, as errors send focus there.
- DataTable: an uncontrolled selection drops rows that were deleted, so after a bulk Archive the bar leaves with its
  rows and the next action sends only what's selected. A row counts as deleted when it leaves `rows` while the view,
  the page and `state.rows` stay the same, so a row on another page stays selected. `useDataTable` takes `paging` to
  tell the two apart.
- DataTable: "Select all N" becomes "Clear selection" in place and keeps focus, and Clear selection moves focus to the
  summary line.
- DataTable: when a sort or a page change fails to load, focus moves to Try again as the alert arrives.
- DataTable shows its loading skeleton while `state.rows` is `'none'` and nothing failed, so a `useServerRows` table
  never shows "No {noun}" or a count of 0 before its first request goes out.
- DataTable: `sortable: true` works in server mode without `value` or `compare`, since the server sorts.
- SelectionBar centers in the viewport when no AppShell holds it. AppShell now adds the bar's offsets itself, beside
  the sidebar on a desktop and above the tab bar on a phone.
- Table: every control in a linked row sits above the row link and takes its own press, in any cell and before or
  after the row header, so a Button in a DataTable column no longer navigates. The rest of the row still does.
  The undocumented `ld-table-control` class is gone.
- Table: a row that holds a Table.RowLink is positioned on its own, so its link covers that row and not the whole
  table. `Table.Row`'s `linked` is deprecated and changes nothing; it's removed in 0.5.0. A `sticky` row-header cell
  confines the link to that cell, as RowLink's doc comment says.
- Table: `ColumnWidth.max` is removed. It was undocumented and had no effect, or made the columns overflow when it
  was below another column's `min`.
- `Table.Root`'s doc comment shows on hover again.
- DataTable: a row whose `rowActions` returns no actions has no ••• in the table layout, as in the card layout.
- DataTable cards: the sort and select-all bar stays mounted while the skeleton shows, as the table's header does, so
  a sort answered with a skeleton keeps focus on the Sort menu.
- DataTable cards: a card with no link, checkbox or actions takes focus on its title, so Load more lands on the first
  new card, as it lands on the row header in the table layout.
- A glass Card is opaque under `prefers-reduced-transparency`, as every other glass surface is.
- Enter on a Switch inside a form clicks the form's default button, as Enter on a native checkbox does: that button's
  `onClick` runs, and a disabled default button means no submit. An image button counts as the default button, and a
  form with no submit button doesn't submit, as from a native checkbox.
- A Switch answers a press over `size-hit-min` in every density, though its track is drawn 30px tall.
- An uncontrolled GlassBar of links marks the item whose `href` is the page's path, so a page loaded at its second
  item no longer marks the first. A Cmd, Ctrl, Shift or Alt click leaves the mark where it is.
- Checkbox runs the cleanup a React 19 callback ref returns.
- StepIndicator's one-line summary is read on narrow screens, where it's all that shows. It's a group named "Progress",
  since its steps aren't links.
- An inner layer using `useBackOnEscape` takes Escape before the screen's PageHeader, even when both opened in the
  same commit or the screen turned `backOnEscape` back on while the layer was open. Of several inner layers, the most
  recently activated one takes it.
- The docs for PageHeader's `focusOnMount` and `backOnEscape` describe what they do: the heading takes focus each time
  `focusOnMount` turns `true`, and `backOnEscape` yields to the focused field when its text changed.
- Switch, SegmentedControl, Disclosure, Avatar and GlassBar take HTML attributes such as `id`, `data-*` and
  `aria-describedby`, and a `ref`. Each lands on the element the person sees and acts on: Switch's `role="switch"`
  element (its `id` and form props go on the native checkbox Base UI keeps, so `<label htmlFor>` names it), the
  `<fieldset>`, the `<section>`, the `<img>` or initials `<span>` and the `<nav>`. Switch and SegmentedControl also
  take `required` and `form`, and Switch takes `value`, `uncheckedValue`, `readOnly` and `inputRef`. Switch's type
  names each prop it supports and holds no Base UI type.
- A Switch's `onKeyDown` that prevents Enter's default stops the implicit submit.
- Avatar passes `loading`, `decoding`, `referrerPolicy` and `crossOrigin` to its `<img>`.
- Table.Root passes HTML attributes to its `<table>`, while `className`, `style` and `ref` stay on the scroll box.
- SegmentedControl and Table.Root run the cleanup a React 19 callback ref returns, as Checkbox does.
- Checkbox puts `style` and `hidden` on its wrapper with `className`, so `<Checkbox hidden />` hides the drawn box too.
  Every other attribute and the `ref` go on the input.
- Button takes `ref` as a plain prop, as React 19 allows, and no longer wraps itself in `forwardRef`. A ref typed for
  either element still fits.
