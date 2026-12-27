import { useMemo, useState } from 'react';
import { DataTable } from '@/components/lede/blocks/data-table';
import { FilterBar, filterRows } from '@/components/lede/blocks/filter-bar';
import { defineColumns, type TableView } from '@/components/lede/blocks/use-data-table';

interface Host { name: string; region: string; state: string }

const noun = { one: 'host', other: 'hosts' };
const columns = defineColumns<Host>([
  { id: 'name', label: 'Name', value: (h) => h.name, sortable: true },
  { id: 'region', label: 'Region', value: (h) => h.region, sortable: true },
  { id: 'state', label: 'State', value: (h) => h.state, sortable: true },
]);
const filters = [
  { id: 'region', label: 'Region', options: ['Frankfurt', 'Oregon', 'Tokyo'] },
  { id: 'state', label: 'State', options: ['Running', 'Stopped', 'Failed'] },
];
// What each filter reads from a row. A server that filters gets view.filter instead, and needs none of this.
const read = { q: (h: Host) => h.name, region: (h: Host) => h.region, state: (h: Host) => h.state };

export function HostTable({ hosts }: { hosts: Host[] }) {
  const [view, setView] = useState<TableView>({ sort: [] });
  const rows = useMemo(() => filterRows(hosts, view.filter, read), [hosts, view.filter]);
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
      <DataTable
        caption="Hosts"
        noun={noun}
        columns={columns}
        rows={rows}
        getRowId={(h) => h.name}
        rowHeader="name"
        view={view}
        onViewChange={setView}
      />
    </>
  );
}
