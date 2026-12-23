import * as React from 'react';
import { Button } from '@lede/button';
import { Dialog, DialogClose } from '@lede/dialog';
import { Notice } from '@lede/notice';
import { RadioGroup } from '@lede/radio-group';
import { Select } from '@lede/select';
import { TextField } from '@lede/text-field';
import { ToastProvider, useToast } from '@lede/toast';
import { PageHeader } from '@lede/blocks/page-header';

/** Select and RadioGroup in one form, which prints what it submits. */
function HostForm() {
  const [said, setSaid] = React.useState('nothing yet');
  const [region, setRegion] = React.useState('');
  const [failed, setFailed] = React.useState(false);
  return (
    <section aria-label="Host form" className="docs-section">
      <form onReset={() => setSaid('nothing yet')} onSubmit={(e) => { e.preventDefault(); setSaid(new URLSearchParams(new FormData(e.currentTarget) as unknown as Record<string, string>).toString()); }}>
        <Select name="region" label="Region" required placeholder="Choose a region" value={region} onChange={(e) => setRegion(e.target.value)} hint="Where it runs." options={['Oregon', 'Virginia', { value: 'fra', label: 'Frankfurt' }]} />
        <Select name="size" label="Size" defaultValue="s-2" options={[{ label: 'Shared', options: ['s-1', 's-2'] }, { label: 'Dedicated', options: [{ value: 'd-4', label: 'd-4', disabled: true }] }]} />
        <RadioGroup name="access" label="Who can sign in" required hint="You can change it later." error={failed ? 'Choose who can sign in.' : undefined} options={['Only you', { value: 'team', label: 'Your team', hint: '12 people.' }, { value: 'all', label: 'Everyone', disabled: true }]} />
        <Button type="submit">Create host</Button>
        <Button type="reset">Start over</Button>
      </form>
      <Button onClick={() => setFailed(true)}>Fail the group</Button>
      <p>Submitted: {said}</p>
    </section>
  );
}

function Dialogs() {
  const [said, setSaid] = React.useState('nothing yet');
  const [renaming, setRenaming] = React.useState(false);
  return (
    <section aria-label="Dialogs" className="docs-section">
      <Dialog
        open={renaming}
        onOpenChange={setRenaming}
        keepOnOutsidePress
        trigger={<Button>Rename</Button>}
        title="Rename the host"
        description="Links to the old name keep working."
        actions={<><DialogClose>Cancel</DialogClose><Button variant="filled" type="submit" form="rename">Save</Button></>}
      >
        <form id="rename" onSubmit={(e) => { e.preventDefault(); setSaid(String(new FormData(e.currentTarget).get('name'))); setRenaming(false); }}>
          <TextField name="name" label="Name" defaultValue="edge-1" />
        </form>
      </Dialog>
      <Dialog trigger={<Button>Read the terms</Button>} title="Terms" actions={<DialogClose>Done</DialogClose>}>
        {Array.from({ length: 40 }, (_, i) => <p key={i}>Term {i + 1}. The host stays up while you pay for it.</p>)}
      </Dialog>
      <p>Renamed to: {said}</p>
    </section>
  );
}

function Notices() {
  const [count, setCount] = React.useState(0);
  return (
    <section aria-label="Notices" className="docs-section">
      <Button onClick={() => setCount((n) => n + 1)}>Archive one</Button>
      {count ? <Notice tone="positive" announceAs="polite" action={{ label: 'Undo', onSelect: () => setCount(0) }} onDismiss={() => setCount(0)}>{count} archived</Notice> : null}
    </section>
  );
}

function Toasts() {
  const toast = useToast();
  const [undone, setUndone] = React.useState(0);
  const n = React.useRef(0);
  const close = React.useRef(() => {});
  return (
    <section aria-label="Toasts" className="docs-section">
      <Button onClick={() => toast({ text: 'Report exported', tone: 'positive' })}>Toast</Button>
      <Button onClick={() => toast({ text: 'Host removed', action: { label: 'Undo', onSelect: () => setUndone((u) => u + 1) } })}>Toast with Undo</Button>
      <Button onClick={() => toast({ text: 'The backup failed', tone: 'critical' })}>Critical toast</Button>
      <Button onClick={() => { n.current += 1; toast({ text: `Job ${n.current} done`, timeout: 0 }); }}>Lasting toast</Button>
      <Button onClick={() => { close.current = toast({ text: 'Uploading', timeout: 0 }); }}>Start upload</Button>
      <Button onClick={() => close.current()}>End upload</Button>
      <Dialog trigger={<Button>Dialog with a toast</Button>} title="Copy the link"><Button onClick={() => toast({ text: 'Link copied', timeout: 0 })}>Copy</Button></Dialog>
      <p>Undone: {undone}</p>
    </section>
  );
}

export function EverydayFixtures() {
  return (
    <ToastProvider>
      <div className="ld-flow">
        <PageHeader title="Everyday controls" />
        <HostForm />
        <Dialogs />
        <Notices />
        <Toasts />
      </div>
    </ToastProvider>
  );
}
