import { Select } from '@/components/lede/select';

export function HostFields() {
  return (
    <>
      <Select name="region" label="Region" required placeholder="Choose a region" options={['Oregon', 'Virginia', 'Frankfurt']} />
      <Select
        name="size"
        label="Size"
        hint="You can change it later."
        defaultValue="s-2"
        options={[
          { label: 'Shared', options: [{ value: 's-1', label: '1 GB' }, { value: 's-2', label: '2 GB' }] },
          { label: 'Dedicated', options: [{ value: 'd-4', label: '4 GB' }, { value: 'd-8', label: '8 GB' }] },
        ]}
      />
    </>
  );
}
