'use client';

import { useState } from 'react';
import { DataTable } from '@/components/lede/blocks/data-table';
import { defineColumns } from '@/components/lede/blocks/use-data-table';
import { Page } from '@/components/lede/blocks/page';
import { PageHeader } from '@/components/lede/blocks/page-header';
import { Button } from '@/components/lede/button';
import { Dialog, DialogClose } from '@/components/lede/dialog';
import { Select } from '@/components/lede/select';
import { TextField } from '@/components/lede/text-field';
import { useToast } from '@/components/lede/toast';

interface Host { id: string; region: string }

const columns = defineColumns<Host>([
  { id: 'name', label: 'Name', value: (h) => h.id, sortable: true },
  { id: 'region', label: 'Region', value: (h) => h.region, sortable: true },
]);

export function Hosts({ rows: initial }: { rows: Host[] }) {
  const [rows, setRows] = useState(initial);
  const [open, setOpen] = useState(false);
  const toast = useToast();
  return (
    <Page render={<main />}>
        <PageHeader title="Manage hosts" summary={`${rows.length} hosts`} back={{ href: '/', label: 'Hosts' }} />
        <Dialog
          open={open}
          onOpenChange={setOpen}
          trigger={<Button variant="filled">Add a host</Button>}
          title="Add a host"
          actions={<><DialogClose>Cancel</DialogClose><Button variant="filled" type="submit" form="add">Add</Button></>}
        >
          <form
            id="add"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const id = String(form.get('name'));
              setRows((all) => [...all, { id, region: String(form.get('region')) }]);
              setOpen(false);
              toast({ text: `${id} added`, tone: 'positive' });
            }}
          >
            <TextField label="Name" name="name" required />
            <Select label="Region" name="region" options={['Oregon', 'Frankfurt']} />
          </form>
        </Dialog>
        <DataTable
          caption="Hosts"
          noun={{ one: 'host', other: 'hosts' }}
          rowHeader="name"
          rows={rows}
          getRowId={(h) => h.id}
          columns={columns}
        />
    </Page>
  );
}
