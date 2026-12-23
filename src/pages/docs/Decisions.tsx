import { Fragment, type ReactNode } from 'react';
import { PageHeader } from '@lede/blocks/page-header';
import { Disclosure } from '@lede/disclosure';
import { tokenFamilies } from './Foundations';
import tokens from '../../../tokens/tokens.json';
import { floors, fills } from '../../../tokens/contrast.json';
import exceptions from '../../../tokens/literal-exceptions.json';
import registry from '../../../registry.json';
import pkg from '../../../package.json';

interface Decision { title: string; summary: ReactNode; why: ReactNode; cost: ReactNode; heldBy: ReactNode[] }
interface Group { id: string; title: string; lead?: string; decisions: Decision[] }

const { text, control } = floors;
const THEMES = tokens.color.themes.length;
const ACCENTS = tokens.color.tokens.filter((t) => t.name.startsWith('preset-')).length;
const NOT_CONTROLS = Object.keys(fills.notControls).length;
const REFLOW = tokens.breakpoint.tokens.find((t) => t.name === 'breakpoint-reflow')!.value;
const breakpoint = (name: string) => tokens.breakpoint.tokens.find((t) => t.name === `breakpoint-${name}`)!.value;
const atDefault = (em: string) => `${parseFloat(em) * 16}px`;
const [SIDEBAR, SPLIT] = [breakpoint('sidebar'), breakpoint('split')];
// "@base-ui/react@^1.9.0" is the package "@base-ui/react".
const PACKAGES = [...new Set(registry.items.flatMap((item) => item.dependencies ?? []))].map((dep) => dep.replace(/(.)@[^@]*$/, '$1'));

const REPO = pkg.repository.url.replace(/\.git$/, '');
/** The branch or tag that links to the repo's files point at. */
const SOURCE_REF = 'main';
/** A file or folder in the repo, linked to its page on GitHub. */
const Path = ({ to }: { to: string }) => <a className="docs-path" href={`${REPO}/${to.endsWith('/') ? 'tree' : 'blob'}/${SOURCE_REF}/${to}`}><code>{to}</code></a>;

/** "a, b and c", each in code: Lede’s lists have no serial comma. */
const codeList = (names: string[]) => names.map((name, i) => (
  <Fragment key={name}>{i === 0 ? '' : i === names.length - 1 ? ' and ' : ', '}<code>{name}</code></Fragment>
));

const GROUPS: Group[] = [
  {
    id: 'markup', title: 'Markup',
    decisions: [
      {
        title: 'Semantic HTML first',
        summary: 'Each component starts from the native element, and Base UI fills in where HTML has no control for the job.',
        why: <>A native element brings its keyboard handling, form behavior and screen-reader semantics from the browser. SegmentedControl is a <code>{'<fieldset>'}</code> of radio inputs, and Checkbox is an <code>{'<input type="checkbox">'}</code>.</>,
        cost: <>The browser draws parts of a native control itself. The sort on a data table’s cards is a <code>{'<select>'}</code>, and its open list is the browser’s own.</>,
        heldBy: [
          <>The Semantic HTML first rule in <Path to="CONTRIBUTING.md" />, in review.</>,
          <>axe, run on every route by <Path to="tests/a11y.spec.ts" />, in all {THEMES} themes on desktop and in <code>light</code> and <code>dark-hc</code> on a phone, first with every Disclosure and collapsible table closed and then with each one open, fails a control inside a button, a control without a name and ARIA that an element’s role doesn’t allow.</>,
        ],
      },
      {
        title: 'One h1 per screen',
        summary: <>Every screen has one <code>{'<h1>'}</code>, its regions are named and its headings step down one level at a time.</>,
        why: 'Screen-reader users move through a page by heading and by landmark, so the outline is how they find their way around it.',
        cost: <>A component that can sit at more than one depth takes its heading level as a prop, such as Disclosure’s <code>headingLevel</code>, so the page that places it keeps the outline in order.</>,
        heldBy: [
          <><Path to="tests/a11y.spec.ts" /> loads every route, in all {THEMES} themes on desktop and in <code>light</code> and <code>dark-hc</code> on a phone, and expects exactly one visible <code>{'<h1>'}</code>.</>,
          <>In the same test, axe’s <code>heading-order</code> rule fails a skipped level, and <code>landmark-unique</code> fails two landmarks of one kind with the same name.</>,
          <>The One h1 per screen rule in <Path to="CONTRIBUTING.md" />, in review, for naming each region.</>,
        ],
      },
      {
        title: 'Each control names what it acts on',
        summary: <>No two controls of one role in the same region share a name: a row’s menu is “More actions for WI-1001”, not “More actions” fifty times.</>,
        why: 'A screen reader user and an agent reading the accessibility tree both pick a control by its role and name inside its region. Two controls they can’t tell apart send the action to the wrong row.',
        cost: <>A component that repeats a control per row builds its name from the row’s own name, so a row needs a name of its own. DataTable takes it from the row header’s column.</>,
        heldBy: [
          <><Path to="tests/agent-names.spec.ts" /> loads every Daybook screen, on desktop and on a phone, and fails when two visible controls in one named region share a role and a name.</>,
          <>The rule under One h1 per screen in <Path to="CONTRIBUTING.md" />, in review, for screens outside Daybook.</>,
        ],
      },
    ],
  },
  {
    id: 'accessibility', title: 'Accessibility',
    decisions: [
      {
        title: 'Contrast is measured',
        summary: `Every color is measured on what it sits on. Text needs ${text.standard}:1 and controls ${control.standard}:1, and text in the high-contrast themes needs ${text.hc}:1.`,
        why: 'Contrast decides whether people with low vision can read text and find controls. axe, as the tests run it, checks only the text on screen and only at AA, so the build measures every pair itself.',
        cost: <>Every color needs a pair. A new color token or <code>color-mix()</code> fails the build until <Path to="tokens/contrast.json" /> says what it sits on. Glass in light and dark holds only <code>foreground</code>, <code>--ld-destructive-on-tint</code> and the ring over content of any color, and to hold those its tint is 0.78 and 0.88 opaque.</>,
        heldBy: [
          <><code>npm run contrast</code> (<Path to="scripts/check-contrast.mjs" />), part of every build, measures each pair in all {THEMES} themes and with each of the {ACCENTS} accent presets standing in for primary, and fails any pair under its floor.</>,
          <>Its -hc fill walk reads every rule in <Path to="registry/" /> that paints a control fill and fails one with no <code>--input</code> edge in -hc. Fields, selects, Switch tracks and the selected segment draw that edge in light and dark too, and the walk fails one that draws it only in -hc. <Path to="tokens/contrast.json" /> lists {NOT_CONTROLS} rules whose fill isn’t a control, each with its reason.</>,
          <>Its knob edge read measures a switch knob by its fill or the 1px edge that starts <code>shadow-knob</code>, whichever is stronger.</>,
          <><Path to="tests/contrast-gate.spec.ts" /> runs the gate on altered copies of its inputs, an -hc edge removed and a knob without its edge among them.</>,
          <>axe in <Path to="tests/a11y.spec.ts" /> checks the text on screen on every route, in all {THEMES} themes on desktop. A phone renders DOM of its own, such as the tab bar and the data table’s cards, and runs axe in <code>light</code> and <code>dark-hc</code>, so its DOM is seen in a dark theme and a high-contrast one. What that gives up is a phone-only element whose colors fail only in <code>dark</code> or <code>light-hc</code>, such as a tab bar label drawn in <code>--border</code> in dark alone. Nothing checks that case. This gate measures only the pairs <Path to="tokens/contrast.json" /> declares, and it doesn’t read which tokens a CSS rule puts together.</>,
        ],
      },
      {
        title: 'Large text reflows',
        summary: 'At 200% browser text on a phone, no page scrolls sideways and text is cut off only where a component truncates it on purpose. At 300% on a 320px phone, no page scrolls sideways either.',
        why: 'Type sizes are in rem, so they follow the reader’s text size setting, and every layout makes room for that. Rows keep their text clear of their values, and at 360px and 412px wide no page grows wider than at 100%.',
        cost: <>Large text makes a screen longer. A row’s value and a group’s summary move under the title when the two don’t fit side by side. In a window under {REFLOW} of the browser’s text size (<code>breakpoint-reflow</code>), a row’s subtitle wraps and SummaryCard’s figure takes the smaller <code>title-1</code>. GlassBar’s labels stop growing at their default size, so its places still fit. SelectionBar wraps its count and actions onto lines of their own.</>,
        heldBy: [
          <><Path to="tests/reflow.spec.ts" /> loads every route at 200% text at 320, 390 and 412px wide, every route at 300% at 320px, and the workbench at 300% at 390 and 412px too. It reads each route first with every Disclosure and collapsible table closed and then with each one open, since a closed panel’s text takes no space. It fails on a page that scrolls sideways, text cut off by a box that clips it, a row’s title or subtitle under its value and a title beside its value narrower than its longest word. At 100% text at 320 and 390px it reads every route only for a title beside its value narrower than its longest word, where a word wider than the whole line may break. At 200% and 300% text on a 1280px window it reads <code>/app/settings</code> and the list fixture for the same, and it fails on a group summary under its title that doesn’t start at the title’s edge. A component’s own ellipsis or line clamp passes, except on a row subtitle (an inbox preview aside), the workbench’s title and a select’s chosen option, which must show in full. At 300% it also fails on a Button, GlassBar or GlassToolbar item, accent swatch or Switch whose label runs past its edge. One cut passes there: on <code>/app/work</code>, the sort select’s “Due, ascending”, since a select draws its option on one line and that option is wider than the screen at 300%.</>,
          <><Path to="tests/a11y.spec.ts" /> checks that no page is wider at 200% text than at 100%, at the phone widths it tests.</>,
          <>The same spec selects a message at 200% and 300% text on phones and fails when a SelectionBar label is cut off, two of its parts cross or a part leaves the screen. It also fails when SelectionBar reaches down over the tab bar.</>,
          <>CI runs both on Linux. A page that fits with macOS fonts can fail there, and the Linux container that <Path to="CONTRIBUTING.md" /> describes, with DejaVu Sans, reproduces those failures. Reflow results come from CI or that container.</>,
        ],
      },
      {
        title: 'Breakpoints follow text size',
        summary: 'Window breakpoints are in em of the browser’s text size, so at 200% text a layout changes at twice the window width.',
        why: <>Text at twice the size needs the room a window half as wide would give it, so the layout a phone gets is the one that fits. At the default size the breakpoints fall where they did in px: the sidebar at {SIDEBAR} ({atDefault(SIDEBAR)}) and side-by-side panes at {SPLIT} ({atDefault(SPLIT)}).</>,
        cost: <>At 200% text a 1280px window shows the tab bar and one pane at a time. DataTable’s card width (<code>breakpoint-card-narrow</code>) stays in px, because em in a container query is the container’s font size. A text-size change on an open page moves the CSS at once, but takes effect in script on reload: Chromium sends no <code>change</code> event for it, so <code>useStackedPanes</code> keeps its old answer until then.</>,
        heldBy: [
          <><code>npm run literals</code> fails on a number in a media query that isn’t a breakpoint in that breakpoint’s unit, so a window breakpoint left in px fails the build.</>,
          <><Path to="tests/reflow.spec.ts" /> opens <code>/app/inbox</code> and <code>/layouts/workbench</code> in a 1280px window at 100% and 200% text, and checks the tab bar, the sidebar and how many workbench panels show. The script hides the workbench’s panels, so the test also holds <code>useStackedPanes</code> to the CSS.</>,
          <>The same spec opens a message at 1024px and checks it shows without its list, and opens the docs site’s layouts at 1280px and 200% text and checks the previews start at Narrow.</>,
        ],
      },
      {
        title: 'Hit areas are measured',
        summary: <>Every control answers a press over at least 24×24px in every density, and over 44×44px in <code>touch</code>. Wherever a finger can be used, a row’s ••• answers over 44×44px too.</>,
        why: 'A target is the area a press reaches, which can be larger than the box that’s drawn, so it’s measured where the press lands. A small control drawn at its size keeps a dense layout dense and still takes a finger.',
        cost: <><code>touch</code> makes controls 36, 44 and 56px tall, and the ••• 44px, so screens are longer. Small Buttons, SegmentedControl options, Switches and AppShell footer links reach the hit area with an overhang that a neighbor closer than half the difference would share. On a phone in <code>regular</code> the row •••’s overhang takes 2px of the row link, and the check lets a neighbor take up to 4px of a target’s edge. A link inside a sentence and a row slid aside to show its actions are exempt.</>,
        heldBy: [
          <><Path to="tests/hit-area.spec.ts" /> presses around the center of every link, button, input, select, switch and divider on every route, in each density, with <code>elementFromPoint</code>, so a pseudo-element’s hit area counts and a neighbor’s doesn’t. On a phone it also checks the ••• in <code>regular</code> and <code>compact</code>.</>,
        ],
      },
      {
        title: 'Focus lands on purpose',
        summary: <>Focus moves to where the person acts next: a new screen’s <code>{'<h1>'}</code>, the first field that needs fixing or the control that opened a menu or a form. Back, Forward and a back link return it to where the person was.</>,
        why: <>Keyboard and screen-reader users carry on from wherever focus is, so it goes where the next step starts. A link lands on the title of what it opens, such as an Inbox message. A step that asks for typing, a choice or a confirmation lands on its field, its chosen option or its primary button, so Enter moves on. Focus stays on a sort control, switch, radio group, checkbox or Disclosure that changes in place, and paging moves it to the new page. A removal keeps the reader’s place on the row that took the removed one’s place, and Undo lands on what it brought back.</>,
        cost: <>A component that removes the focused control has to say where focus goes next. After an archive, InboxFlow and DataTable move focus to the next row, or the list’s heading or the table’s summary line when nothing is left, and Inbox’s notice holds the top of the list so its Undo stays in view. Each new screen or action adds its rows to <Path to="tests/focus-table.ts" />. The demo app finds a returning element again by its tag and its href or name, so an element that comes back renamed falls back to the screen’s heading, and a screen whose rows load later, such as Work, calls <code>restoreFocus()</code> once they’re in. Its heading holds focus until then, so focus moves twice there: the h1, then the row. WorkPage moves focus to its heading in a layout effect when a failure’s controls leave. No check tells it from <code>useEffect</code> under React 19.2, which runs that commit’s passive effects inside it too, after Dismiss and after Try again’s reply (observed). The layout effect keeps the move from resting on React’s scheduling. One gap is known: a PageHeader that <code>{'<Activity>'}</code> prerendered keeps focus off its heading when it’s revealed while a control inside <code>{'<main>'}</code> has focus.</>,
        heldBy: [
          <><Path to="tests/focus-table.ts" /> says where focus lands on each route and after each action. <Path to="tests/focus-arrival.spec.ts" />, <Path to="tests/focus-actions.spec.ts" /> and <Path to="tests/keyboard-paths.spec.ts" /> run its rows by keyboard on desktop and by touch on a phone. They check each landing, the Tab stops around it and that Enter and Escape do nothing where nothing should happen.</>,
          <>A row marked <code>test.fixme</code> is behavior that isn’t built yet, and it enforces nothing until it’s turned on.</>,
          <><Path to="tests/focus-trail.ts" /> samples the focused element on every frame, and a row fails when a frame shows <code>{'<body>'}</code> on the way to a landing. On a route change it holds because PageHeader focuses its heading in the same commit, after any other move.</>,
          <>An in-page link’s target has <code>tabindex="-1"</code>, so the browser moves focus there along with the view. <Path to="tests/focus-actions.spec.ts" /> checks the sidebar layout’s Projects link.</>,
          <><Path to="src/focus-restoration.ts" /> records the last element focused inside <code>{'<main>'}</code> on each history entry and focuses it again on Back, Forward and a link to the entry just before, such as a back link. InboxFlow returns a closed message to its row itself. The arrival table’s Back column and the back-link rows in <Path to="tests/focus-actions.spec.ts" /> check both.</>,
          <>The <code>strict-desktop</code> project runs the focus and keyboard specs against React’s development build, where StrictMode runs each effect twice, as <code>npm run dev</code> and most apps in development do. A production build runs each effect once, so it can’t show a move lost to the second run. A replayed effect belongs to React’s lifecycle, which is the same at every viewport, so no phone project repeats this. A phone’s taps reach the same effects as desktop’s keys. The swipe rows, which only a finger can drive, also run in <code>strict-desktop</code> with the phone’s viewport and touch (<code>strictTouch</code> in <Path to="tests/focus-table.ts" />). What it no longer checks is an effect on any other phone path, such as a tap in the single-pane inbox, that breaks only when replayed. The phone project still runs those rows without StrictMode. The cost is a second build on each test runner and the focus rows run twice (<Path to="playwright.config.ts" />).</>,
          <>PageHeader focuses its heading on mount only when the document has focus, so it never pulls focus into an embedded frame or a background tab (<Path to="registry/lede/blocks/page-header.tsx" />). <Path to="tests/focus-arrival.spec.ts" />, <Path to="tests/onboarding.spec.ts" /> and <Path to="tests/a11y.spec.ts" /> check the heading has focus.</>,
          <>The profile and onboarding forms focus the first invalid field when a submit fails. The field is invalid and described by its error before focus arrives, and the errors are announced after the move, so a field that already had focus is heard too. A field with an error checks itself again on each change, so the error leaves once the value is fixed. <Path to="tests/profile.spec.ts" /> and <Path to="tests/onboarding-flow.spec.ts" /> check the profile’s Name, Email and Short bio and onboarding’s Name and Email, and the error rows in <Path to="tests/focus-table.ts" /> check what is said.</>,
          <>Escape backs out one layer per press. PageHeader’s <code>backOnEscape</code> activates the back link, and an open menu or dialog, an IME composition or a field the person changed keeps its Escape first. InboxFlow ends selection mode, then closes the open message, and ProfileFlow cancels an unchanged edit. Of several layers using <code>useBackOnEscape</code>, the one activated last takes the press. The <code>escape</code> column of <Path to="tests/focus-table.ts" /> and the layer tests in <Path to="tests/keyboard-paths.spec.ts" /> check each one, and <Path to="tests/primitives.spec.ts" /> checks an inner layer backs out before its PageHeader.</>,
          <>DataTable’s Next and Previous move focus to the summary line above the new page, and Load more moves it to the first new row, in the commit that renders them. The paging rows in <Path to="tests/focus-table.ts" /> check every frame from the press to the landing, in client and server mode, in Work and on the docs page.</>,
          <>Enter acts. OnboardingFlow runs on Enter from Replay onboarding to Today: each step is a native <code>{'<form>'}</code>, its arrival target takes focus in the commit that shows it, and PageHeader yields to that move. Enter on Lede’s Switch clicks its form’s default button, as Enter on a checkbox does. On touch, Daybook starts Account at its h1, so the on-screen keyboard doesn’t cover the step (<Path to="registry/lede/input-modality.ts" />). The <code>enter</code> column of <Path to="tests/focus-table.ts" /> and the onboarding tests in <Path to="tests/keyboard-paths.spec.ts" /> check each step.</>,
          <>Menus come from Base UI, which returns focus to the trigger when a menu closes. <Path to="tests/row-menu.spec.ts" /> checks this on a data table row and <Path to="tests/focus-actions.spec.ts" /> on an Inbox row.</>,
          <>A removal keeps the reader’s place. InboxFlow and DataTable move focus to the row that took the removed one’s place, else the one before, in the commit that takes the row away, so no frame shows <code>{'<body>'}</code>. Below the sidebar’s breakpoint a focus target scrolls clear of the tab bar. The removal rows in <Path to="tests/focus-table.ts" />, <Path to="tests/a11y.spec.ts" /> and the 32px tests in <Path to="tests/inbox.spec.ts" /> check the landing, the tab bar and the sticky notice. An Undo whose restore renders later keeps focus on its button until the messages are back, and a DataTable’s Done whose checkbox has gone, as it does when the table becomes cards, lands on the summary line. Side by side, Enter on the open message’s row moves focus to its title.</>,
        ],
      },
      {
        title: 'A title shows the ring after a key press',
        summary: <>When focus lands on a screen’s title after a key press, such as Enter on a link, Escape or Back, the title shows Lede’s focus ring. After a click, a tap or a cold load it shows none.</>,
        why: 'A sighted keyboard user who presses Back or Escape needs to see where focus went before pressing Tab. Someone who clicked or tapped already knows where they are, and a ring around the title on every page load would only be noise.',
        cost: <>Chromium matches <code>:focus-visible</code> on an element that script focuses before any input, as on a cold load, so the CSS alone would ring the title on every cold load. It matches after a click on a link that keys had focused, too. <code>focusLanding()</code> in <Path to="registry/lede/input-modality.ts" />, part of <code>lede-utils</code>, focuses with <code>focusVisible: false</code> unless the most recent input was a key press. PageHeader’s <code>{'<h1>'}</code>, InboxFlow’s message title and WorkbenchShell’s <code>{'<h1>'}</code> land through it, so one listener holds the state for all three.</>,
        heldBy: [
          <>Every arrival row in <Path to="tests/focus-table.ts" /> checks the title it lands on. On desktop, reached by Enter on a link, Back or Forward, it shows the ring. After a cold load, and on a phone after a tap, it shows none. The row that opens a message from its row checks the message title the same way.</>,
          <><Path to="tests/focus-arrival.spec.ts" /> checks that a click into a page, Back after it, a click on a message and a click on a link that keys had focused show no ring. It checks that Escape after a click shows it, and that the ring shows while the key is still down. Each ring is read as an outline in the color of <code>--ring</code>.</>,
        ],
      },
      {
        title: 'Groups are named once',
        summary: <>Fields are named by their FormSection’s <code>legend</code>, and a control that is a group, such as SegmentedControl or AccentPicker, by its own <code>label</code>.</>,
        why: 'A group inside a group of the same name is read twice. A section that holds one such control is a plain container, so its legend shows and the control alone says the name.',
        cost: <>That section takes <code>group={'{false}'}</code> and the same name twice, once as <code>legend</code> and once as <code>label</code>, and its description reaches the control through <code>descriptionId</code>.</>,
        heldBy: [<><Path to="tests/flow-findings.spec.ts" /> checks that Mode, Corners and Accent are each one named group, and that Accent is read with its description.</>],
      },
      {
        title: 'Announcements',
        summary: 'InboxFlow’s notices and DataTable’s sort announcements go into a live region that was on the page before the message arrived.',
        why: 'Screen readers announce a change to a live region they already know about, so a region that arrives with its text can go unheard.',
        cost: <>Both announce through <code>@react-aria/live-announcer</code>, one more package to install. Its region sits outside every pane, so InboxFlow’s notice is heard while a narrow screen shows a message. DataTable’s refresh notice is the exception: it mounts with its text.</>,
        heldBy: [
          <><Path to="tests/spoken.ts" /> records each text added to a live region, with whether the region was already there and rendered.</>,
          <><Path to="tests/demo-state.spec.ts" /> uses it to check that a deleted message’s notice reaches such a region, and <Path to="tests/inbox.spec.ts" /> that each notice is spoken once.</>,
          <><Path to="tests/data-table.spec.ts" /> checks that a sort’s announcement reaches the announcer’s polite region.</>,
        ],
      },
      {
        title: 'Reader preferences',
        summary: 'Reduced motion, reduced transparency, more contrast and forced colors each change how Lede draws.',
        why: 'People turn these settings on because they need them, and a setting made once in the browser reaches every component.',
        cost: <>Reduced motion’s values are <code>!important</code> on <code>:root</code> and on every theme root, so a project that retunes a motion token, through ThemeProvider’s <code>tokens</code> too, still gets reduced motion. Forced colors remove backgrounds and shadows, so buttons, cards and other filled shapes carry a border there.</>,
        heldBy: [
          <><Path to="tests/reduced-motion.spec.ts" /> checks for 1ms and a linear spring under reduced motion, with motion tokens a project sets after Lede.</>,
          <><Path to="tests/forced-colours.spec.ts" /> checks that each control on the routes it walks keeps a boundary, a focus ring and a state beyond font weight, and that each edge drawn with <code>box-shadow</code>, in any theme, has a twin in forced colors.</>,
          <><Path to="tests/theme-scope.spec.ts" /> checks that <code>prefers-contrast: more</code> moves each provider to its high-contrast theme.</>,
          <>Under reduced transparency, glass draws as a solid card. <Path to="tests/primitives.spec.ts" /> checks that a glass Card has the plain card’s color and no blur there.</>,
        ],
      },
    ],
  },
  {
    id: 'tokens', title: 'Tokens',
    decisions: [
      {
        title: 'Tokens only',
        summary: <>Every number and color in registry CSS comes from <code>tokens/tokens.json</code> or from an exception that says why.</>,
        why: <>One source makes a theme, a density or a corner shape a single change that every component follows. The file holds all {tokenFamilies.count} token families, and <code>npm run tokens</code> generates the CSS from it, so the two can’t drift apart.</>,
        cost: 'A new value needs a token, or an exception with its reason. A media query can’t read a custom property, so breakpoints are written out as numbers, and the gate matches each one to its token.',
        heldBy: [
          <><code>npm run literals</code> (<Path to="scripts/check-literals.mjs" />), part of every build, fails on a number or color in registry CSS that comes from no token. A color is a hex value, a color function, a named color such as <code>white</code> or a Tailwind palette utility in <code>@apply</code>, such as <code>bg-red-500</code>.</>,
          <>Before 0.4.0 was released, the gate read only hex values and color functions, so a named color or a palette utility would have passed. The registry CSS had none.</>,
          <><Path to="tokens/literal-exceptions.json" /> holds {exceptions.length} exceptions, each with its reason, and the gate fails one that matches nothing.</>,
          <><Path to="tests/literal-gate.spec.ts" /> runs the gate on altered copies of the CSS.</>,
        ],
      },
      {
        title: 'Overlays keep their theme',
        summary: 'Every overlay puts ThemeScope directly inside its portal.',
        why: 'A portal renders outside its ThemeProvider’s wrapper, so without a scope an overlay loses the theme around it.',
        cost: 'An overlay a project builds itself needs ThemeScope too. The Components page shows how.',
        heldBy: [
          <><Path to="tests/theme-scope.spec.ts" /> reads every file under <Path to="registry/" /> and fails a <code>.Portal</code> without ThemeScope directly inside it, and any <code>createPortal</code>.</>,
          <>The same file opens menus inside the site’s provider and nested ones, in all {THEMES} themes, and checks that each takes its own provider’s theme. Each surface loads once and the page moves through the themes, by the emulated OS scheme and the stored high-contrast pref. It runs on desktop: a portal’s theme doesn’t depend on the viewport, and the data table’s cards are a 380px pane at any width. <Path to="tests/a11y.spec.ts" /> and <Path to="tests/row-menu.spec.ts" /> open row menus by touch on a phone.</>,
        ],
      },
      {
        title: 'The nearest provider decides',
        summary: <>Everything inside a ThemeProvider follows the nearest one: its tokens, motion, high contrast, solid glass and <code>dark:</code> utilities.</>,
        why: <>Providers nest, so a light panel can sit in a dark app. Each theme root sets <code>--ld-scheme</code>, <code>--ld-contrast</code> and <code>--ld-glass</code>, every element inherits them from its nearest root, and a rule that depends on the theme asks for them with a style query, such as <code>@container style(--ld-contrast: high)</code>. The motion aliases resolve again on every theme root, so motion tokens a provider sets reach its components.</>,
        cost: <>Style queries on custom properties need Chrome 111, Safari 18 or Firefox 151, and in an older browser the rules inside one don’t apply. <code>@scope</code> runs in Safari 17.4 and Firefox 146, and it can’t carry a Tailwind variant: Tailwind writes a variant inside the utility’s own rule, where a nested <code>@scope</code> styles the scope root.</>,
        heldBy: [
          <><Path to="tests/theme-nesting.spec.ts" /> nests light inside dark, high contrast and solid glass, then dark inside that light, and checks a <code>dark:</code> utility, a Card’s edge and a glass Card at each level. It also fails a rule in Lede’s CSS that reaches a descendant through a theme attribute outside its style query.</>,
          <><Path to="tests/reduced-motion.spec.ts" /> sets motion tokens on a ThemeProvider and checks a Button inside it, with and without reduced motion.</>,
        ],
      },
    ],
  },
  {
    id: 'api', title: 'API',
    decisions: [
      {
        title: 'Consistent names',
        summary: <>A heading prop is <code>title</code>, and a value callback is named for its prop: <code>value</code> and <code>onValueChange</code>, <code>open</code> and <code>onOpenChange</code>.</>,
        why: <>Names that follow one pattern can be guessed from the ones you know. HTML’s names stay where the meaning matches, such as <code>onChange</code> on a wrapper that passes native input props through. Classes start <code>ld-</code> and component custom properties <code>--ld-</code>, which keeps them apart from a project’s own.</>,
        cost: <>A rename keeps its old name for one release, marked <code>@deprecated</code> with the release that removes it, and the new name wins when both are passed.</>,
        heldBy: [
          <>The Names and Prefixes rules in <Path to="CONTRIBUTING.md" />, in review. Names also covers registry titles, which name the components you import.</>,
          <>Color that carries meaning is a <code>tone</code> declared with <code>ToneSubset</code>, so a value outside <code>Tone</code> fails the build’s typecheck.</>,
        ],
      },
      {
        title: 'Flows are router-agnostic',
        summary: 'A flow takes its data, hrefs and callbacks from the app. It fetches nothing and imports no router.',
        why: <>A flow drops into any React app, whatever its router or data layer. Its links render through LinkProvider, so they use the app’s own link component.</>,
        cost: <>The app does the wiring: fetching, routing and saving. Daybook’s pages in <Path to="src/pages/app/" /> show it for each flow.</>,
        heldBy: [
          <>The layers section of <Path to="CONTRIBUTING.md" />, in review.</>,
          <><Path to="scripts/check-registry.mjs" />, part of every build, fails a registry file whose relative import isn’t installed with it. The site’s <code>@/</code> and <code>@lede/</code> aliases fail there too, so a flow can’t import the docs site’s code. It also fails a dynamic import with a computed path, two files with one target and a file under <Path to="registry/" /> that no item lists.</>,
          <><Path to="tests/registry-gate.spec.ts" /> runs the gate on altered copies of the registry.</>,
        ],
      },
      {
        title: 'Custom elements where React is too much',
        summary: <>A page with no build step gets everyday controls as custom elements, such as <code>{'<ld-switch>'}</code>, in <code>lede-elements.js</code>. DataTable, Chat, CommandPalette and the flows stay React only.</>,
        why: <>A Claude artifact is often one page with a list, a few switches and a question before a delete. The elements do that in about {'20\u00a0KB'} beside the stylesheet, where React and <code>lede.js</code> take about {'800\u00a0KB'}, and one line of HTML makes each control. They render into the page itself, with no shadow root, so Lede’s stylesheet, a page’s own script and a form all reach the native input inside.</>,
        cost: <>The nine controls exist twice, so a change to one of those components changes its element too. The elements are experimental, and take <code>heading</code> where React takes <code>title</code>, because HTML’s <code>title</code> is a tooltip.</>,
        heldBy: [
          <><Path to="tests/lede-elements.spec.ts" /> puts each element beside its React component in every theme and expects the same sizes, places, colors and accessibility tree. It also runs axe over the guide’s page in every theme and look, and drives each element by keyboard.</>,
          <>The guide, <Path to="scripts/design-system/artifacts.md" />, is what that test opens, so an example that stops working fails.</>,
        ],
      },
      {
        title: 'Generated screens draw with Lede',
        summary: <>The <code>json-render</code> item lets a model’s reply be a Lede screen: a catalog of components for its prompt, a registry that draws each one and <code>SpecView</code>.</>,
        why: <>A catalog, a registry and the components they draw only work when they agree. Shipped as one item, they change with each release, and an app’s own files import them from <code>@/components/lede/</code> like any other item.</>,
        cost: <>It adds <code>@json-render/core</code>, <code>@json-render/react</code> and <code>zod</code> for the apps that install it, pinned at one version, since the prompt’s rewrites match that version’s text: an upgrade is a bump and a run of the prompt test. A model can build only from the entries in the catalog. PageHeader takes a level 3 title, for a screen under a chat message, and a back button, for a detail that opens in place, so the registry draws every header with it. <code>SpecView</code> keeps each screen’s state in a store of its own, so a person can use a screen while it streams, and a value they change stays theirs when the stream later sends it.</>,
        heldBy: [
          <><Path to="scripts/check-registry.mjs" /> fails the item when a file it installs imports a component it doesn’t list.</>,
          <><Path to="registry/lede/json-render/catalog-fit.ts" /> and <Path to="integrations/json-render/tests/specs.test.tsx" />, which also checks each heading level <code>SpecView</code> takes, and the chat’s tests in <Path to="integrations/json-render-chat/tests/" />.</>,
          <><Path to="integrations/json-render-chat/tests/model-replies.test.tsx" /> streams replies a model wrote from the chat’s prompt and fails on one that doesn’t parse, that <code>check</code> finds an issue in, such as an action the catalog doesn’t have, or that draws other titles, rows or buttons than its spec holds. Some were recorded before the catalog opened items in place: they bind an <code>open</code> action the catalog no longer has, some of them on rows whose press then opens no View. The test expects <code>check</code> to report exactly those issues and no others, until the replies are recorded again against the current catalog.</>,
        ],
      },
    ],
  },
  {
    id: 'footprint', title: 'Footprint',
    decisions: [
      {
        title: 'Runs on a server and in the browser',
        summary: <>Lede renders in Next.js as well as in a browser-only app. A file that runs in the browser says so with <code>'use client'</code>, and <code>ThemeScript</code> sets the theme before the first paint.</>,
        why: 'A server can’t see whether the person’s system is dark. Without a script the page would start light and turn dark once React runs.',
        cost: <>The script is inline, so a strict Content Security Policy has to pass its <code>nonce</code>. A server component can’t read a part such as <code>Table.Root</code>, so those go in a client file.</>,
        heldBy: [
          <><Path to="scripts/check-registry.mjs" /> fails a registry file that calls a hook, sets an event handler or builds on Base UI without <code>'use client'</code> on its first line.</>,
          <><Path to="integrations/next/tests/next.spec.ts" /> loads a built Next app with its scripts held back, in a light, dark and high contrast system, and fails on a wrong theme or any console error.</>,
        ],
      },
      {
        title: 'Few dependencies',
        summary: `The registry installs ${PACKAGES.length} packages besides React, and every component arrives as source in your project.`,
        why: 'Source in your project can be read and changed like your own code. Each package is one more to keep up to date.',
        cost: <>Moving to a later tag runs the same <code>add</code> with <code>-o</code>, which overwrites your copies, edits included.</>,
        heldBy: [
          <>Each item lists its packages under <code>dependencies</code> in <Path to="registry.json" />, which this page reads: {codeList(PACKAGES)}. Review keeps the list short.</>,
          <><Path to="scripts/check-registry.mjs" />, part of every build, fails a registry file that imports a package its item and their registryDependencies don’t list. React and React DOM are the packages no item lists. Before 0.4.0 was released, the gate read only relative imports, so an unlisted package would have passed.</>,
        ],
      },
      {
        title: 'Performance has a budget',
        summary: <>DataTable is timed against a plain <code>{'<table>'}</code> with the same rows, and the tests fail when it falls too far behind.</>,
        why: 'Each feature adds work for every row. Times depend on the machine, so the budget is a ratio to a plain table measured in the same browser.',
        cost: 'The ratio varies from machine to machine, so the budget catches a large regression. A smaller one shows in the ratios the test logs.',
        heldBy: [
          <><Path to="tests/perf-budget.spec.ts" /> mounts and sorts both tables in turn and compares the median ratios with its budget. It runs alone, so nothing else competes for the CPU: after the other projects locally, and on a runner of its own in CI.</>,
        ],
      },
    ],
  },
  {
    id: 'checks', title: 'Checks',
    decisions: [
      {
        title: 'Docs samples are code that compiles',
        summary: 'Each section on Components and Blocks ends with its item’s install command and, where it has one, the smallest working code for it.',
        why: 'A reader pastes a sample into an app, so it has to run there: with its imports and nothing the docs page defines for itself. Each sample is a file the typecheck reads, so a prop that changes breaks the build before it breaks the docs.',
        cost: <>A new component or block needs a section with its install command, and usually a file in <Path to="src/pages/docs/samples/" /> named for its registry item. Another example of the same item, such as DataTable’s narrow layout, is a file in <Path to="src/pages/docs/examples/" />, which the typecheck reads too.</>,
        heldBy: [
          <><code>npm run typecheck</code>, where <Path to="tsconfig.json" /> maps the install path <code>@/components/lede/*</code> to <code>registry/lede/*</code>.</>,
          <><Path to="tests/usage.spec.ts" />: every component and block in <Path to="registry.json" /> has an install command on its page, each command names real items, and each sample shows its file character for character.</>,
        ],
      },
      {
        title: 'The site reads without JavaScript',
        summary: <>Each docs page has a Markdown version, such as <code>/components.md</code>, and each registry item a reference page. <code>llms.txt</code> links them all, and every page fetched without JavaScript links <code>llms.txt</code>.</>,
        why: <>Coding agents and fetch tools read a page’s HTML and run no script. The docs render on the client, so each page alone is the same empty shell, and a missing file that answered with that shell would look like a page. The Markdown is built from the pages the site renders and from the registry’s source, so it says what the site says. It’s served as plain text, because some fetch tools read a <code>Content-Type: text/markdown</code> response as HTML and drop the JSX in its code.</>,
        cost: <>Each build renders every docs page in Node, so a page reads nothing from the browser while it renders. A live example on a docs page sits in <code>{'<Live>'}</code>, which the Markdown leaves out: an interactive one outside it fails the build, and a static one shows in the Markdown. The fallback is its own copy in <Path to="index.html" />, apart from the pages’. A route loaded from the address bar, other than <code>/</code>, runs the Worker once to get its shell, where before the shell came from the assets alone. That load counts as a Worker request, and when the Worker fails or its plan’s request limit runs out, a deep link fails with it.</>,
        heldBy: [
          <>The build itself, through <Path to="scripts/llms/markdown.mjs" />: it fails a page whose Markdown keeps an element a reader acts on, such as a field, a button other than a Disclosure’s or an element with a control’s role, with or without text, and a page that skips a heading level. It names the page and the element.</>,
          <><Path to="tests/llms.spec.ts" /> fetches <code>llms.txt</code> and every file it links on this site, and every Markdown file those link in turn, and expects each served as plain text, never the shell. Each Markdown file opens with YAML front matter whose <code>type</code> makes it an Open Knowledge Format concept, then its one <code>{'<h1>'}</code>, and a link’s fragment names one of its target’s headings. The files are an Open Knowledge Format v0.2 bundle: <code>/index.md</code> carries only <code>okf_version</code>, <code>/reference/index.md</code> no front matter, both hold only headings and entries, every entry’s relative link is served and every concept is listed. That holds for every Markdown file in the build, read from disk: a file with no front matter, or one no index lists, fails, and so does an index beyond those two. It expects a reference page for every registry item, and each sample’s code, character for character, on its reference page and on a docs page that links that page; a sample no docs page links yet reads on its reference page alone. A reference page lists each type its props tables and declarations name from another item, beside the table or the declarations that name it, with a link to the page that declares it. It says which attributes a component takes beyond its props table: the test lists each of those sentences, read against its component, and renders the component to find the attribute the sentence names on the element it names. A reference page also says which items its install command adds only for the example. <Path to="public/_headers" /> holds the UTF-8 plain-text rules for Markdown and text files, which the test server doesn’t read, so the test reads the file.</>,
          <><Path to="tests/no-javascript.spec.ts" /> reads the shell’s HTML and expects the text and links outside <code>{'<head>'}</code> and <code>{'<noscript>'}</code>. It expects the fallback shown with scripts off, never painted with them on and gone once React mounts.</>,
          <><Path to="tests/worker.spec.ts" /> calls the Worker, <Path to="worker/index.ts" />, for a path no asset matches: 404 for one whose last segment has a file extension, and the shell for any other, with the request’s method and headers.</>,
        ],
      },
      {
        title: 'Docs install with the code',
        summary: <>Each registry item installs its reference page at <code>components/lede/docs/&lt;item&gt;.md</code>, and <code>lede-theme</code> installs a guide beside them: every item of the release and the README’s setup sections.</>,
        why: <>A coding agent in a sandbox often can’t reach the docs site, and then the vendored source is all it has. Docs that come in the same JSON as the code are there wherever the code is, and match its release.</>,
        cost: <>Each item’s JSON carries a page of Markdown, and a project gets a <code>docs</code> folder it didn’t ask for. Tailwind scans it unless the project’s CSS says <code>@source not</code>. Building the registry renders every docs page, as the site’s build does.</>,
        heldBy: [
          <><Path to="tests/registry-docs.spec.ts" /> reads every item’s JSON as the registry build writes it and expects its page, with this release, and each relative link in it naming a page installed with it. It expects the guide to link every item and to hold the README’s setup sections and their code, character for character, and that adding the docs twice leaves one copy.</>,
        ],
      },
      {
        title: 'The table store follows table-core',
        summary: <>The server-rows store behind useServerRows is a copy of the one in <code>@fairchild/table-core</code>, kept identical to a pinned release.</>,
        why: 'The store installs with the block as source, so a project needs no package for it. The store is maintained and tested in table-core, and a copy that falls behind loses that work without a sign.',
        cost: 'A fix to the store lands in table-core first, then in Lede as a re-sync and a new pin. Lede’s doc comments on the shared types stay its own, so those declarations are compared as code with their comments left out.',
        heldBy: [
          <><Path to="tests/table-core-parity.spec.ts" /> hashes <Path to="registry/lede/blocks/server-rows-store.ts" /> without its import lines, and the shared types and selection functions in <Path to="registry/lede/blocks/use-data-table.ts" /> without comments, and fails when either differs from the pinned table-core commit. Its failure message says how to re-sync and re-pin.</>,
          <>The <code>server-rows-*</code> specs in <Path to="tests/" /> are ports of table-core’s tests for the store, run against Lede’s copy.</>,
        ],
      },
      {
        title: 'Integrations build against main',
        summary: <>Each app in <code>integrations/</code> shows Lede beside another project, such as json-render, and reads Lede’s source from <code>registry/</code>. One draws the same chat without Lede, to compare against.</>,
        why: <>An example that installs a past release shows how Lede used to work. Reading the source in <Path to="registry/" /> means a change to a component reaches each example in <Path to="integrations/" /> in the same pull request, and a break there shows in CI.</>,
        cost: <>Every pull request installs, builds and tests each entry, on a runner of its own. An entry keeps its own package manifest and lockfile, so its dependencies never reach the registry or the site.</>,
        heldBy: [
          <>The <code>integrations</code> job in <Path to=".github/workflows/ci.yml" />, which runs each entry’s <code>npm run build</code> and <code>npm test</code>.</>,
          <>For json-render, <Path to="registry/lede/json-render/catalog-fit.ts" /> fails the typecheck on a catalog prop its Lede component doesn’t take, and <Path to="integrations/json-render/tests/specs.test.tsx" /> fails on a recorded spec with a type the registry can’t draw or an issue <code>check</code> finds, and on a row whose chevron opens nothing. <Path to="integrations/json-render/tests/spec-view.e2e.ts" /> draws specs in <code>SpecView</code> in a browser and fails when a field isn’t checked right before each action that reads it, when an action before a held one loses its repeat item, when a row acts before the View it opens arrives or when focus falls to <code>&lt;body&gt;</code>. <Path to="integrations/json-render/tests/app.e2e.ts" /> opens the page’s Inbox in place, with Escape and Back.</>,
          <>The chat entry uses the same item. <Path to="integrations/json-render-chat/tests/mock-transport.test.ts" /> fails when the spec a scripted reply builds doesn’t pass the catalog, <Path to="integrations/json-render-chat/tests/server.test.ts" /> starts the server and checks that the model sees its earlier screens, and <Path to="integrations/json-render-chat/tests/chat.e2e.ts" /> drives the chat in a browser: a reply’s order, focus, an item opened in place with Back and Escape, Stop, Escape, Try again, an action held back while a field it reads fails, each error shown only after a press, a list that fills in as it streams, typing and presses kept while a reply streams and axe. <Path to="integrations/json-render-chat/tests/guide.e2e.ts" /> drives the guide around it: each screen’s link and h1, Back to where the person was, each reply’s account of what was sent, streamed, built and done, and axe on each screen in each theme at 390 and 1280 pixels and 200% text. <Path to="integrations/json-render-chat/tests/install.test.ts" /> fails when a file the chat copies imports a Lede file that the documented install command doesn’t bring. <Path to="integrations/json-render-chat/tests/real.e2e.ts" /> runs the AI SDK’s own transport against the server and a fake Anthropic: a reply that draws, a connection that drops partway, a malformed body, a follow-up that carries what the person left in a screen, a reply that only patches an earlier screen, focus handed on when a control or a row leaves, kept where the person moved on, a row switched on while its list streams in and a form whose pattern holds back a short ZIP code while its number field takes a decimal.</>,
          <>The plain chat entry draws the same conversations from json-render’s shadcn components, to compare against. It runs the chat entry’s tests of the mock, the server and the chat in a browser on its own catalog, and <Path to="integrations/json-render-chat-plain/tests/specs.test.tsx" /> fails on a scripted screen its registry can’t draw or its catalog rejects.</>,
        ],
      },
    ],
  },
  {
    id: 'writing', title: 'Writing',
    decisions: [
      {
        title: 'One plain voice',
        summary: 'Everything Lede says leads with its takeaway, in plain US English.',
        why: 'Text that says what a thing is, what it’s for and how to use it leaves the judgment to the reader. Summaries are at most two sentences. The text has no marketing words, no contrast framing and no serial comma, rendered strings use curly quotes and dates follow en-US.',
        cost: 'No script checks prose, so each change’s text is read against the rules in review.',
        heldBy: [<>The Writing section of <Path to="CONTRIBUTING.md" />, in review.</>],
      },
    ],
  },
  {
    id: 'contributing', title: 'Contributing', lead: 'How a change to Lede itself is checked and recorded.',
    decisions: [
      {
        title: 'Each check is seen failing',
        summary: 'Each new or changed test or gate is shown failing once in review, on a broken copy of the code it guards.',
        why: 'A check seen only passing can pass whatever the code does. A failure on a known break shows that it reads what it claims to.',
        cost: 'A pull request that adds or changes a check takes one more run, on a mutant it names, and then puts the code back.',
        heldBy: [
          <>The “Before you open a pull request” section of <Path to="CONTRIBUTING.md" />, in review.</>,
          <><Path to="tests/contrast-gate.spec.ts" />, <Path to="tests/literal-gate.spec.ts" /> and <Path to="tests/registry-gate.spec.ts" /> run their gates on altered copies of their inputs, so those three keep their mutants in the suite.</>,
        ],
      },
      {
        title: 'A release is published once, from a green commit',
        summary: <>A <code>v*</code> tag publishes its registry to <code>r/&lt;tag&gt;</code> once, and only after CI’s <code>check</code> passed on the tagged commit.</>,
        why: 'A project pins a release’s URL and its files are cached as immutable, so a file published by mistake stays out there. Checking CI first keeps a red commit from becoming a release.',
        cost: 'A tag pushed right after a merge waits for CI, up to 45 minutes, before it publishes. A fix to a published release is a new version.',
        heldBy: [
          <><Path to=".github/workflows/deploy.yml" /> reads the tagged commit’s <code>check</code> run from GitHub Actions and stops before publishing unless it passed.</>,
          <><Path to=".github/workflows/mirror-registry.yml" /> copies a release to the <code>registry</code> branch only once the site serves it, byte for byte, and leaves a release already there as it was.</>,
          <><Path to="scripts/publish-r2.mjs" /> refuses a release that’s already in R2, with exit code 3, and uploads the release marker last. <Path to="tests/publish-r2.spec.ts" /> runs it against stand-ins for wrangler and R2’s S3 API.</>,
          <>The Worker, <Path to="worker/index.ts" />, answers 404 for a release item until its marker exists, sends the CORS header on errors and preflights, and serves media typed by extension in a sandbox. <Path to="tests/worker.spec.ts" /> calls it in Node with an in-memory bucket.</>,
        ],
      },
      {
        title: 'Released notes stay as shipped',
        summary: <>New changelog lines go under <code>{'##\u00a0Unreleased'}</code> at the top, and a release renames it to the version. A released section stays as it shipped.</>,
        why: 'A consumer reads a released section as the record of what that version did, so editing it later changes the record they upgraded from.',
        cost: <>A correction to a released note is a new line under <code>{'##\u00a0Unreleased'}</code>.</>,
        heldBy: [<>The “Before you open a pull request” section of <Path to="CONTRIBUTING.md" />, in review.</>],
      },
      {
        title: 'The README writes the install steps',
        summary: 'Overview renders the install steps from the README, so the site and the repository give one set of steps.',
        why: 'A newcomer meets the steps on the site or on GitHub, and two copies of them drift apart.',
        cost: <>A README change can change the site, so it runs the whole suite in CI. Step 1’s commands stay the site’s own, because they pin the version from <Path to="package.json" />, and the README’s copy of them has to match.</>,
        heldBy: [
          <><Path to="tests/code-examples.spec.ts" /> reads each fenced block from step 2 of the README on and expects Overview to show it, character for character. It also expects <code>/overview.md</code> to hold every fenced block and <code>###</code> heading of the README’s install section in order, step 1’s included, and each block of the new-app setup under its label. <Path to="tests/readme.spec.ts" /> expects every registry URL in the README, the components.json example’s included, to pin that version.</>,
          <>The chat example’s guide draws How it works and Build it from <Path to="integrations/json-render-chat/README.md" /> the same way. <Path to="integrations/json-render-chat/tests/guide.e2e.ts" /> expects How it works and Build it to show each paragraph, list item and table row of their sections in order, with Markdown’s marks gone, and each fenced block character for character. It checks that its links point at the repo and, with literal text, which way the curly quotes face. <Path to="integrations/json-render-chat/tests/markdown.test.tsx" /> fails when the README uses Markdown the renderer doesn’t draw, and checks the quotes after code and bold.</>,
        ],
      },
    ],
  },
];

/** For the Overview's card. */
export const decisionCount = GROUPS.reduce((sum, group) => sum + group.decisions.length, 0);

export function Decisions() {
  return (
    <div className="ld-flow">
      <PageHeader title="Decisions" back={{ href: '/', label: 'Overview' }} summary="What Lede decided about how it’s built and why. Each decision names its cost and the check that holds it." />
      {GROUPS.map((group) => (
        <section key={group.id} aria-labelledby={group.id} className="docs-section">
          <h2 id={group.id} className="text-title-3">{group.title}</h2>
          {group.lead ? <p className="docs-intro">{group.lead}</p> : null}
          {group.decisions.map((d) => (
            <Disclosure key={d.title} title={d.title} summary={d.summary} headingLevel={3} className="wrap-anywhere">
              <dl className="docs-regions">
                <div><dt className="text-muted-foreground">Why</dt><dd>{d.why}</dd></div>
                <div><dt className="text-muted-foreground">Cost</dt><dd>{d.cost}</dd></div>
                <div>
                  <dt className="text-muted-foreground">Held by</dt>
                  <dd>{d.heldBy.length > 1 ? <ul className="docs-rules list-disc">{d.heldBy.map((h, i) => <li key={i}>{h}</li>)}</ul> : d.heldBy[0]}</dd>
                </div>
              </dl>
            </Disclosure>
          ))}
        </section>
      ))}
    </div>
  );
}
