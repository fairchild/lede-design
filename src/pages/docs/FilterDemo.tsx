import * as React from 'react';
import { DataTable } from '@lede/blocks/data-table';
import { FilterBar, filterRows } from '@lede/blocks/filter-bar';
import { defineColumns, type TableView } from '@lede/blocks/use-data-table';
import { StatusText } from '@lede/status-text';

const STATES = { Running: 'positive', Stopped: 'neutral', Failed: 'critical' } as const;
interface Host { name: string; region: string; state: keyof typeof STATES }

const HOSTS: Host[] = [
  { name: 'edge-1', region: 'Oregon', state: 'Running' },
  { name: 'edge-2', region: 'Frankfurt', state: 'Failed' },
  { name: 'edge-3', region: 'Tokyo', state: 'Running' },
  { name: 'build-1', region: 'Oregon', state: 'Stopped' },
  { name: 'build-2', region: 'Frankfurt', state: 'Running' },
  { name: 'queue-1', region: 'Oregon', state: 'Failed' },
];
const noun = { one: 'host', other: 'hosts' };
const columns = defineColumns<Host>([
  { id: 'name', label: 'Name', value: (h) => h.name, sortable: true, card: 'title' },
  { id: 'region', label: 'Region', value: (h) => h.region, sortable: true, card: 1 },
  { id: 'state', label: 'State', value: (h) => h.state, cell: (h) => <StatusText tone={STATES[h.state]}>{h.state}</StatusText>, sortable: true, card: 'status' },
]);
const filters = [
  { id: 'region', label: 'Region', options: ['Frankfurt', 'Oregon', 'Tokyo'] },
  { id: 'state', label: 'State', options: Object.keys(STATES) },
];
const read = { q: (h: Host) => h.name, region: (h: Host) => h.region, state: (h: Host) => h.state };

export function FilterDemo() {
  const [view, setView] = React.useState<TableView>({ sort: [] });
  const rows = React.useMemo(() => filterRows(HOSTS, view.filter, read), [view.filter]);
  return (
    <>
      <FilterBar
        label="Filter hosts"
        search={{ id: 'q', label: 'Search names' }}
        filters={filters}
        value={view.filter}
        onValueChange={(filter) => setView((v) => ({ ...v, filter }))}
        total={rows.length}
        noun={noun}
      />
      <DataTable caption="Hosts" noun={noun} columns={columns} rows={rows} getRowId={(h) => h.name} rowHeader="name" view={view} onViewChange={setView} narrow="cards" />
    </>
  );
}
