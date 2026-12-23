import * as React from 'react';
import { PageHeader } from '@lede/blocks/page-header';
import { Button } from '@lede/button';
import { SegmentedControl } from '@lede/segmented-control';
import { Switch } from '@lede/switch';
import { TextField } from '@lede/text-field';
import { Select } from '@lede/select';
import { RadioGroup } from '@lede/radio-group';
import { SearchField } from '@lede/search-field';
import { Avatar } from '@lede/avatar';
import { Card } from '@lede/card';
import { ListGroup, ListRow } from '@lede/list';
import { StatusText } from '@lede/status-text';
import { CodeBlock } from '@lede/code-block';
import { Disclosure } from '@lede/disclosure';
import { AlertDialog } from '@lede/alert-dialog';
import { Dialog, DialogClose } from '@lede/dialog';
import { Notice } from '@lede/notice';
import { ToastProvider, useToast } from '@lede/toast';
import { GlassBar, GlassToolbar, GlassToolbarButton, GlassToolbarSeparator } from '@lede/glass-bar';
import { ThemeProvider } from '@lede/theme-provider';
import { Checkbox } from '@lede/checkbox';
import { Table } from '@lede/table';
import { CodeExample } from './CodeExample';
import { Usage } from './Usage';
import { Live } from './twin';

const PICTURE = `${import.meta.env.BASE_URL}avatar-sample.svg`;
const ACTIONS = [{ label: 'Archive', tone: 'neutral' as const }, { label: 'Delete', tone: 'critical' as const }];
const QUARTERS = [['Q1', '$9,850.00'], ['Q2', '$11,200.00'], ['Q3', '$12,400.00']];
const THEME_SCOPE_CODE = `<Dialog.Portal>
  <ThemeScope>
    <Dialog.Popup />
  </ThemeScope>
</Dialog.Portal>`;

const HOSTS = ['api-iad-1', 'cache-lhr-1', 'db-ord-1', 'edge-sfo-2'];
function SearchDemo() {
  const [query, setQuery] = React.useState('');
  const shown = HOSTS.filter((h) => h.includes(query.trim().toLowerCase()));
  return (
    <div className="docs-demo-col">
      <SearchField label="Filter hosts" value={query} onValueChange={setQuery} />
      <ListGroup title="All hosts" summary={query ? `${shown.length} of ${HOSTS.length}` : `${HOSTS.length}`} empty="No host matches." headingLevel={3}>
        {shown.map((h) => <ListRow key={h} title={h} />)}
      </ListGroup>
    </div>
  );
}

const LOG_LINES = [
  '\x1b[2m9:41:02\x1b[0m Building \x1b[1medge-sfo-2\x1b[0m',
  '\x1b[2m9:41:05\x1b[0m Pulling base image',
  '\x1b[2m9:41:07\x1b[0m \x1b[32m✓\x1b[0m Image pushed',
  '\x1b[2m9:41:08\x1b[0m Rolling out to 3 instances',
  '\x1b[2m9:41:20\x1b[0m \x1b[33m! Instance 2 is slow to start\x1b[0m',
  '\x1b[2m9:41:38\x1b[0m \x1b[31m✗ Health check timed out after 30 seconds\x1b[0m',
  '\x1b[2m9:41:38\x1b[0m Traffic stays on \x1b[36mv41\x1b[0m',
];
function LogDemo() {
  const [count, setCount] = React.useState(3);
  return (
    <div className="docs-demo-col">
      <CodeBlock title="Deploy log" ansi follow style={{ '--ld-code-max-height': '7.5rem' } as React.CSSProperties}>
        {LOG_LINES.slice(0, count).join('\n')}
      </CodeBlock>
      <div className="docs-demo">
        <Button onClick={() => setCount((c) => Math.min(c + 1, LOG_LINES.length))} disabled={count === LOG_LINES.length}>Add a log line</Button>
        <Button variant="plain" onClick={() => setCount(3)}>Start over</Button>
      </div>
    </div>
  );
}

function DialogDemo() {
  const [open, setOpen] = React.useState(false);
  const [sent, setSent] = React.useState('');
  return (
    <div className="docs-demo">
      <Dialog
        open={open}
        onOpenChange={setOpen}
        trigger={<Button>Invite someone</Button>}
        title="Invite someone"
        description="They get an email with a link."
        actions={<><DialogClose>Cancel</DialogClose><Button variant="filled" type="submit" form="docs-invite">Send invite</Button></>}
      >
        <form
          id="docs-invite"
          className="docs-demo-col"
          onSubmit={(e) => {
            e.preventDefault();
            setSent(String(new FormData(e.currentTarget).get('email')));
            setOpen(false);
          }}
        >
          <TextField label="Email" name="email" type="email" required placeholder="name@example.com" />
          <Select label="Role" name="role" options={['Can read', 'Can comment', 'Can edit']} />
        </form>
      </Dialog>
      {sent ? <span className="text-subheadline text-muted-foreground">Invite sent to {sent}</span> : null}
    </div>
  );
}

function NoticeDemo() {
  const [archived, setArchived] = React.useState(true);
  const [tip, setTip] = React.useState(true);
  return (
    <div className="docs-demo-col">
      {archived
        ? <Notice tone="positive" action={{ label: 'Undo', onSelect: () => setArchived(false) }}>3 messages archived</Notice>
        : <Notice announceAs="polite" action={{ label: 'Archive', onSelect: () => setArchived(true) }}>3 messages back in the inbox</Notice>}
      <Notice tone="critical" action={{ label: 'Try again', onSelect: () => {} }}>Couldn’t save. Check your connection.</Notice>
      {tip ? <Notice onDismiss={() => setTip(false)}>New: press ⌘K to search everything.</Notice> : null}
    </div>
  );
}

function ToastButtons() {
  const toast = useToast();
  return (
    <div className="docs-demo">
      <Button onClick={() => toast({ text: 'Report exported', tone: 'positive' })}>Export a report</Button>
      <Button onClick={() => toast({ text: 'Host edge-sfo-2 removed', action: { label: 'Undo', onSelect: () => toast({ text: 'Host edge-sfo-2 is back' }) } })}>Remove a host</Button>
      <Button onClick={() => toast({ text: 'The backup failed. Check the disk on db-1.', tone: 'critical' })}>Fail a backup</Button>
    </div>
  );
}

function AlertDialogDemo() {
  const [said, setSaid] = React.useState('');
  return (
    <div className="docs-demo-col">
      <div className="docs-demo">
        <AlertDialog
          trigger={<Button tone="critical">Delete edge-sfo-2</Button>}
          title="Delete edge-sfo-2?"
          description="Its 3 deploy runs go too. You can’t undo this."
          confirmLabel="Delete"
          tone="critical"
          onConfirm={() => setSaid('edge-sfo-2 was deleted. In the demo it comes back.')}
        />
        <AlertDialog
          trigger={<Button>Restart api-iad-1</Button>}
          title="Restart api-iad-1?"
          description="It stops answering for about 20 seconds."
          confirmLabel="Restart"
          onConfirm={() => setSaid('api-iad-1 is restarting.')}
        />
      </div>
      <p className="docs-intro docs-note" role="status">{said}</p>
    </div>
  );
}

function Demo({ id, item, title, summary, children }: { id: string; item: string; title: string; summary: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="docs-section">
      <h2 id={id} className="text-title-3">{title}</h2>
      <p className="docs-intro">{summary}</p>
      {children}
      <Usage title={title} items={[item]} />
    </section>
  );
}

export function Components() {
  return (
    <div className="ld-flow">
      <PageHeader title="Components" summary="The primitives, each a native element where HTML has one. Base UI handles the interactions HTML can’t." />
      <Demo id="c-button" item="button" title="Button" summary={<>A native <code>{'<button>'}</code>, or an <code>{'<a>'}</code> when given <code>href</code>. Of its five variants, <code>"filled"</code> is for the one prominent action in a view.</>}>
        <Live><div className="docs-demo">
          <Button variant="filled">Continue</Button>
          <Button variant="tinted">Add to list</Button>
          <Button>Cancel</Button>
          <Button variant="plain" href="/foundations">Learn more</Button>
          <Button variant="filled" tone="critical">Delete</Button>
          <Button disabled>Disabled</Button>
        </div></Live>
      </Demo>
      <Demo id="c-seg" item="segmented-control" title="SegmentedControl" summary={<>A native <code>{'<fieldset>'}</code> of radio inputs, with a thumb that slides to the checked option. Arrow keys and form submission come from the browser.</>}>
        <Live><div className="docs-demo"><SegmentedControl label="Range" options={['Day', 'Week', 'Month', 'Year']} defaultValue="Week" /></div></Live>
        <p className="docs-intro docs-note">
          It fits the width its container gives it. When the labels don’t fit side by side, their insets narrow, and then
          each takes a row of its own. An <code>auto</code> grid track that holds it, or a flex item holding it without{' '}
          <code>min-width: 0</code>, gives it its labels’ full width, so it can’t fit: give that track{' '}
          <code>minmax(0, 1fr)</code>, or that item <code>min-width: 0</code>.
        </p>
      </Demo>
      <Demo id="c-switch" item="switch" title="Switch" summary={<>A Base UI Switch in an enclosing <code>{'<label>'}</code>. Given a <code>name</code>, it submits with a form through a hidden native input.</>}>
        <Live><div className="docs-demo"><Switch label="Wi-Fi" defaultChecked /><Switch label="Bluetooth" /><Switch label="Disabled" disabled defaultChecked /></div></Live>
      </Demo>
      <Demo id="c-check" item="checkbox" title="Checkbox" summary={<>A native <code>{'<input type="checkbox">'}</code> with a drawn box, named by the <code>{'<label>'}</code> around it or by <code>aria-label</code>. The class <code>ld-checkbox-field</code> on that label keeps a long label in a column beside the box. <code>indeterminate</code> shows the mixed state, such as some rows of a page selected.</>}>
        <Live><div className="docs-demo">
          <label className="ld-checkbox-field"><Checkbox defaultChecked /><span className="ld-checkbox-label">Email me a summary</span></label>
          <label className="ld-checkbox-field"><Checkbox /><span className="ld-checkbox-label">Include archived items</span></label>
          <label className="ld-checkbox-field"><Checkbox indeterminate /><span className="ld-checkbox-label">Select all</span></label>
        </div></Live>
      </Demo>
      <Demo id="c-field" item="text-field" title="TextField" summary={<>A labeled <code>{'<input>'}</code>, or a <code>{'<textarea>'}</code> when given <code>rows</code>, on Base UI Field. The hint and the error are linked to the input with <code>aria-describedby</code>.</>}>
        <Live><div className="docs-demo docs-demo-col">
          <TextField label="Display name" placeholder="Your name" hint="Shown to people you share with." />
          <TextField label="Email" type="email" defaultValue="name@" error="Enter a complete email address." />
          <TextField label="Short bio" rows={3} hint="Up to 160 characters." />
        </div></Live>
      </Demo>
      <Demo id="c-select" item="select" title="Select" summary={<>A labeled native <code>{'<select>'}</code> on Base UI Field, drawn as a TextField. The browser draws the open list, so typing finds an option and a phone shows its own picker.</>}>
        <Live><div className="docs-demo docs-demo-col">
          <Select label="Region" placeholder="Choose a region" options={['Oregon', 'Virginia', 'Frankfurt']} />
          <Select label="Size" hint="You can change it later." defaultValue="s-2" options={[
            { label: 'Shared', options: [{ value: 's-1', label: '1 GB' }, { value: 's-2', label: '2 GB' }] },
            { label: 'Dedicated', options: [{ value: 'd-4', label: '4 GB' }, { value: 'd-8', label: '8 GB' }] },
          ]} />
          <Select label="Billing plan" placeholder="Choose a plan" options={['Monthly', 'Yearly']} error="Choose a plan." />
        </div></Live>
        <p className="docs-intro docs-note">
          With <code>placeholder</code>, nothing is chosen until the person picks. Without it the first option is, as in
          any <code>{'<select>'}</code>. For two to five short choices, SegmentedControl or RadioGroup shows them all.
        </p>
      </Demo>
      <Demo id="c-radio" item="radio-group" title="RadioGroup" summary={<>A native <code>{'<fieldset>'}</code> of radio inputs, one to a row, named by its <code>{'<legend>'}</code>. Each option can carry a line that says what it means.</>}>
        <Live><div className="docs-demo docs-demo-col">
          <RadioGroup label="Who can see this page" defaultValue="team" options={[
            { value: 'me', label: 'Only you' },
            { value: 'team', label: 'Your team', hint: '12 people can read and comment.' },
            { value: 'link', label: 'Anyone with the link', hint: 'Your workspace has turned this off.', disabled: true },
          ]} />
          <RadioGroup label="Deliver it by" options={['Email', 'Text message']} error="Choose how to deliver it." />
        </div></Live>
      </Demo>
      <Demo id="c-search" item="search-field" title="SearchField" summary={<>An <code>{'<input type="search">'}</code> with a visually hidden <code>{'<label>'}</code> and a clear button. Escape clears its text, and on an empty field it goes on to the screen, so PageHeader’s <code>backOnEscape</code> backs out.</>}>
        <Live><SearchDemo /></Live>
      </Demo>
      <Demo id="c-avatar" item="avatar" title="Avatar" summary={<>An <code>{'<img>'}</code> with alt text, or initials on a tint when there’s no picture or it fails to load. Pass <code>alt=""</code> when the name is already beside it, so it isn’t read twice.</>}>
        <Live><div className="docs-demo">
          <Avatar name="Hana Sato" src={PICTURE} size="lg" />
          <Avatar name="Hana Sato" size="lg" />
          <Avatar name="Ben Lindqvist" src={PICTURE} />
          <Avatar name="Ben Lindqvist" />
        </div></Live>
      </Demo>
      <Demo id="c-card" item="card" title="Card" summary={<>A surface for grouped content, rendered as a <code>{'<div>'}</code> or the element you pass to <code>render</code>. A child with the <code>ld-concentric</code> class keeps its corners concentric with the card’s.</>}>
        <Live><div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card render={<article />} padding="sm">
            <div className="ld-concentric bg-primary h-24" />
            <h3 className="text-headline px-2 pt-3 m-0">Concentric by default</h3>
            <p className="text-subheadline text-muted-foreground px-2 pb-1 m-0">Inner radius = <code>--radius-lg</code> − <code>--space-2</code></p>
          </Card>
          <Card padding="md" size="xl">
            <p className="text-title-3 m-0">Storage</p>
            <p className="text-numeral m-0">128</p>
            <p className="text-subheadline text-muted-foreground m-0">GB available</p>
          </Card>
        </div></Live>
      </Demo>
      <Demo id="c-list" item="list" title="ListGroup & ListRow" summary={<>ListGroup is a <code>{'<section>'}</code> with a heading and a <code>{'<ul>'}</code> of ListRows, each a link, a button or a static row. A row’s actions sit in a ••• menu, shown on hover or focus and always on a touch screen, and a touch swipe reveals them too.</>}>
        <Live><ListGroup title="Daybook" summary="Sync on" footer="Each link opens its page in the demo app." headingLevel={3}>
          <ListRow title="Appearance" value="Automatic" href="/app/settings/appearance" />
          <ListRow title="Sync across devices" subtitle="Changes reach all your devices" trailing={<Switch aria-label="Sync across devices" defaultChecked />} />
          <ListRow title="Q4 budget needs your approval" subtitle="From Dana Okafor · 9:41 AM" href="/app/inbox/m1" actions={[{ label: 'Archive', tone: 'neutral' }, { label: 'Delete', tone: 'critical' }]} />
        </ListGroup></Live>
        <p className="docs-intro docs-note">
          A subtitle shows one line and ends in an ellipsis; <code>subtitleLines</code> gives it two lines, or every line
          with <code>'all'</code>. A group’s <code>empty</code> text stands in for its rows when there are none, such as
          when a filter leaves nothing.
        </p>
        <p className="docs-intro docs-note">
          A row with <code>details</code> opens them under itself, in the same list item: the row is a{' '}
          <code>{'<button aria-expanded>'}</code>, its chevron turns down while they show, and find-in-page opens a row
          whose details hold the text. <code>open</code> and <code>onOpenChange</code> control it.
        </p>
        <Live><ListGroup title="Runs" summary="2 today" headingLevel={3}>
          <ListRow title="Deploy edge-sfo-2" subtitle="9:41 AM" value={<StatusText tone="critical">Failed</StatusText>} details={<p className="text-subheadline m-0">The health check timed out after 30 seconds, so traffic stayed on the previous version.</p>} />
          <ListRow title="Deploy api-iad-1" subtitle="8:02 AM" value={<StatusText tone="positive">Done</StatusText>} details={<p className="text-subheadline m-0">Rolled out to 3 of 3 instances in 2 minutes.</p>} />
        </ListGroup></Live>
      </Demo>
      <Demo id="c-status" item="status-text" title="StatusText" summary={<>A status word in a <code>{'<span>'}</code>, colored by its <code>tone</code>, with a dot before it. It takes the size of the text around it, so it fits a ListRow’s <code>value</code>, a table cell or a sentence.</>}>
        <Live><ListGroup title="Hosts" summary="1 failed" headingLevel={3}>
          <ListRow title="edge-sfo-2" subtitle="Deploy failed at 9:41 AM" value={<StatusText tone="critical">Failed</StatusText>} />
          <ListRow title="api-iad-1" subtitle="Plan has 3 changes" value={<StatusText tone="caution">Would change</StatusText>} />
          <ListRow title="db-ord-1" subtitle="Checked 2 minutes ago" value={<StatusText tone="positive">Up to date</StatusText>} />
          <ListRow title="cache-lhr-1" subtitle="Last checked Nov 2" value={<StatusText>Not checked lately</StatusText>} />
        </ListGroup></Live>
        <p className="docs-intro docs-note">
          The words carry the status and the tone only adds color, so a status reads the same without color.
        </p>
      </Demo>
      <Demo id="c-code" item="code-block" title="CodeBlock" summary={<>A <code>{'<figure>'}</code> holding a <code>{'<pre>'}</code> of code or a log, with an optional caption. It grows to a set height and then scrolls, and once its text overflows it becomes a named region a keyboard can scroll.</>}>
        <Live><LogDemo /></Live>
        <p className="docs-intro docs-note">
          With <code>ansi</code>, it reads a terminal’s escape codes: each of the eight colors shows as a token, from{' '}
          <code>ANSI_TOKENS</code>, so every app’s logs agree, and bold, dim, italic and underline keep their look.
          Other codes are dropped and their text stays. A log’s words carry its meaning, as “✗ Health check timed out”
          does, and the color only adds to them. <code>follow</code> keeps the end in view as lines arrive, until the
          reader scrolls up.
        </p>
        <p className="docs-intro docs-note">
          A copy button sits in its top corner, shown while a pointer is over the block or a keyboard is in it, and always
          on a touch screen. It copies the text without escape codes and says “Copied”; where a page may not write the
          clipboard, as in a sandboxed frame, it selects the text and names the keys that copy it. <code>copy={'{false}'}</code>{' '}
          leaves it out, and <code>CopyButton</code> copies any other text. In a page with no build step,{' '}
          <code>lede-copy.js</code> adds the same button to CodeBlock markup.
        </p>
      </Demo>
      <Demo id="c-table" item="table" title="Table" summary={<>A native <code>{'<table>'}</code> in parts: a caption, header cells, one row header per row and optional sort buttons. DataTable builds on it, and on its own it suits a small static table.</>}>
        <Live><Table.Root caption="Quarter totals">
          <Table.Head>
            <Table.Row>
              <Table.HeaderCell>Quarter</Table.HeaderCell>
              <Table.HeaderCell align="end">Amount</Table.HeaderCell>
            </Table.Row>
          </Table.Head>
          <Table.Body>
            {QUARTERS.map(([quarter, amount]) => (
              <Table.Row key={quarter}>
                <Table.RowHeader>{quarter}</Table.RowHeader>
                <Table.Cell align="end">{amount}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root></Live>
      </Demo>
      <Demo id="c-disc" item="disclosure" title="Disclosure" summary={<>A <code>{'<section>'}</code> on Base UI Collapsible, whose heading opens and closes its body and whose summary reads while it’s closed. A closed body stays in the page as <code>hidden="until-found"</code>, so find-in-page can open it.</>}>
        <Live><Disclosure title="This week" summary="2 decisions need you by Thursday" meta="2" headingLevel={3}>
          <p className="m-0">Find-in-page can open this panel.</p>
        </Disclosure></Live>
        <Live><Disclosure title="Spending" summary="On track, $420 under budget" headingLevel={3}>
          <p className="m-0">Detail lives here.</p>
        </Disclosure></Live>
      </Demo>
      <Demo id="c-alert" item="alert-dialog" title="AlertDialog" summary={<>A Base UI AlertDialog: a modal <code>{'role="alertdialog"'}</code> that asks before an action, named by its question, with Cancel and a confirm button. Escape cancels, and a press outside does nothing.</>}>
        <Live><AlertDialogDemo /></Live>
        <p className="docs-intro docs-note">
          Focus opens on the confirm button, and on Cancel when <code>tone</code> is <code>"critical"</code>, so Enter
          never destroys anything by itself. It closes back to the control that opened it, or to <code>finalFocus</code>{' '}
          when that control is gone. Open one from a row action with <code>open</code> and <code>onOpenChange</code>.
        </p>
      </Demo>
      <Demo id="c-dialog" item="dialog" title="Dialog" summary={<>A Base UI Dialog for a short task that keeps the screen behind it, with a body that scrolls and actions that stay in view. On a narrow screen it’s a sheet at the bottom of the window.</>}>
        <Live><DialogDemo /></Live>
        <p className="docs-intro docs-note">
          Focus opens on the body’s first field, or on the title when there’s none or the dialog was opened by touch, so
          a phone’s keyboard stays down. Escape, Close and a press outside close it; <code>keepOnOutsidePress</code>{' '}
          drops the last for a form whose answers would be lost. A task with several steps or a place of its own is a page.
        </p>
      </Demo>
      <Demo id="c-notice" item="notice" title="Notice" summary={<>One line in the page about what just happened, with one action and an optional Dismiss button. <code>announceAs</code> reads it to assistive tech as it appears.</>}>
        <Live><NoticeDemo /></Live>
      </Demo>
      <Demo id="c-toast" item="toast" title="ToastProvider" summary={<>Messages above the page, on Base UI Toast, for news with no place in it, such as a background job that ended. <code>useToast</code> returns the function that shows one.</>}>
        <Live><ToastProvider><ToastButtons /></ToastProvider></Live>
        <p className="docs-intro docs-note">
          A toast leaves after 6 seconds, unless it’s critical or has an action, which stay until they’re closed. F6 moves
          focus to the toasts. When the change is on screen, put a Notice beside it, where people are looking.
        </p>
      </Demo>
      <Demo id="c-theme" item="theme-provider" title="ThemeProvider" summary={<>ThemeProvider sets the scheme, contrast, accent, shape, density and glass (the translucent, blurred material of bars and toolbars) for a subtree. A nested provider inherits each of those it leaves unset, and ThemeScope carries the theme into an overlay’s portal<Live>: open a row’s ••• menu in each panel to compare</Live>.</>}>
        <div className="docs-demo-col">
          <Live><ListGroup title="Page theme" summary="Set by the site" headingLevel={3}>
            <ListRow title="Weekly summary" subtitle="Follows your appearance settings" actions={ACTIONS} />
          </ListGroup></Live>
          <Live><ThemeProvider className="docs-theme-panel" scheme="dark" accent="orange" accentForeground="var(--background)" shape="square" surface="grouped" tokens={{ popover: 'var(--background)' }}>
            <ListGroup title="Its own theme" summary="Dark, orange, square" headingLevel={3}>
              <ListRow title="Draft proposal" subtitle="Overrides the popover token" actions={ACTIONS} />
            </ListGroup>
            <ThemeProvider className="docs-theme-panel">
              <ListGroup title="Inherited theme" summary="Follows the panel" headingLevel={3}>
                <ListRow title="Shared notes" subtitle="Sets no theme props of its own" actions={ACTIONS} />
              </ListGroup>
              <div><Button variant="filled">Approve</Button></div>
            </ThemeProvider>
          </ThemeProvider></Live>
          <CodeExample label="Theming a local overlay" language="tsx" code={THEME_SCOPE_CODE} defaultOpen />
        </div>
      </Demo>
      <Demo id="c-glass" item="glass-bar" title="GlassBar & GlassToolbar" summary={<>GlassBar is a <code>{'<nav>'}</code> of links between places that marks the current one with <code>aria-current</code>, and GlassToolbar is a Base UI Toolbar of actions. Both float on glass.</>}>
        <Live><div className="docs-demo" style={{ background: 'linear-gradient(90deg, var(--preset-teal), var(--preset-orange))', justifyContent: 'center' }}>
          <GlassToolbar aria-label="Photo tools">
            <GlassToolbarButton>Select</GlassToolbarButton>
            <GlassToolbarSeparator />
            <GlassToolbarButton>Share</GlassToolbarButton>
          </GlassToolbar>
          <GlassBar aria-label="Example sections" items={[{ value: 'a', label: 'Home' }, { value: 'b', label: 'Library' }, { value: 'c', label: 'Search' }]} defaultValue="b" />
        </div></Live>
      </Demo>
    </div>
  );
}
