import * as React from 'react';
import { PageHeader } from '@lede/blocks/page-header';
import { CommandButton, CommandPalette, CommandSearch, type CommandItem } from '@lede/blocks/command-palette';
import { AlertDialog } from '@lede/alert-dialog';
import { Button } from '@lede/button';

const ITEMS: CommandItem[] = [
  { id: 'alpha', title: 'Harbor alpha', group: 'Venue', href: '/fixtures/command-palette?chose=alpha' },
  { id: 'beta', title: 'Harbor beta', group: 'Venue', href: '/fixtures/command-palette?chose=beta' },
  { id: 'gamma', title: 'Harbor gamma', group: 'Venue', href: '/fixtures/command-palette?chose=gamma' },
];

/** Answers after a wait with an order of its own, the last venue first and one the page doesn't have, or fails on a query with “gamma”. */
async function search(query: string): Promise<CommandItem[]> {
  await new Promise((r) => setTimeout(r, 700));
  if (query.includes('gamma')) throw new Error('The search failed.');
  return [ITEMS[2], { id: 'delta', title: 'Pier delta', group: 'Venue', href: '/fixtures/command-palette?chose=delta' }, ITEMS[1]];
}

/** The palette and the field over a second search that answers late or fails, and a command beside an open dialog. */
export function CommandPaletteFixtures() {
  const [ran, setRan] = React.useState(0);
  const items = [...ITEMS, { id: 'count', title: 'Count one', group: 'Command', onSelect: () => setRan((n) => n + 1) }];
  return (
    <div className="ld-flow">
      <PageHeader title="Command palette fixtures" back={{ href: '/blocks', label: 'Blocks' }} />
      <CommandSearch label="Find a venue" items={items} search={search} />
      <CommandPalette label="Venue palette" shortcut="j" items={items} search={search} trigger={<CommandButton label="Open the palette" shortcut="j" />} />
      <AlertDialog title="Leave the page?" confirmLabel="Leave" onConfirm={() => {}} trigger={<Button>Ask first</Button>} />
      <p>Counted {ran}</p>
    </div>
  );
}
