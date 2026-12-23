import { RadioGroup } from '@/components/lede/radio-group';

export function WhoCanSee({ error }: { error?: string }) {
  return (
    <RadioGroup
      name="access"
      label="Who can see this page"
      required
      error={error}
      options={[
        { value: 'me', label: 'Only you' },
        { value: 'team', label: 'Your team', hint: '12 people can read and comment.' },
        { value: 'link', label: 'Anyone with the link', hint: 'They can read it without an account.' },
      ]}
    />
  );
}
