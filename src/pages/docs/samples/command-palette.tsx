import { CommandButton, CommandPalette, type CommandItem } from '@/components/lede/blocks/command-palette';

const items: CommandItem[] = [
  { id: 'today', title: 'Today', group: 'Page', href: '/', suggested: true },
  { id: 'billing', title: 'Billing', group: 'Page', href: '/settings/billing', keywords: ['invoice', 'plan', 'card'], suggested: true },
  { id: 'edge-sfo-2', title: 'edge-sfo-2', group: 'Host', description: 'Failed its last deploy', href: '/hosts/edge-sfo-2' },
];

export function AppSearch({ onInvite }: { onInvite: () => void }) {
  const commands: CommandItem[] = [{ id: 'invite', title: 'Invite someone', group: 'Command', onSelect: onInvite, suggested: true }];
  return <CommandPalette label="Search" items={[...items, ...commands]} trigger={<CommandButton label="Search" />} />;
}
