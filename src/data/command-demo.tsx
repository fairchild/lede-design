import type { CommandItem } from '@lede/blocks/command-palette';
import { IconGear, IconInbox, IconTable } from '@/icons';
import { initialMessages } from './inbox';
import { allWorkItems } from './work-items';

export const DEMO_COMMANDS: Array<CommandItem & { done: string }> = [
  { id: 'mark-read', title: 'Mark all messages read', keywords: ['unread', 'clear'], done: 'Marked every message read, for this demo only.' },
  { id: 'new-work', title: 'New work item', keywords: ['create', 'add', 'task'], done: 'Started a work item, for this demo only.' },
  { id: 'pause', title: 'Pause notifications for an hour', keywords: ['mute', 'quiet', 'do not disturb', 'snooze'], done: 'Paused notifications for an hour, for this demo only.' },
].map((command) => ({ ...command, group: 'Command', icon: <IconGear />, suggested: true }));

const MESSAGES: CommandItem[] = initialMessages.map((message, place) => ({
  id: message.id, title: message.subject, description: `${message.from}: ${message.preview}`, group: 'Message', href: `/app/inbox/${message.id}`, icon: <IconInbox />, suggested: place < 3,
}));
const WORK: CommandItem[] = allWorkItems.slice(0, 60).map(({ id, title, status, assignee }) => ({
  id, title, description: `${id}, ${status.toLowerCase()}, ${assignee.name}`, group: 'Work item', href: `/app/work/${id}`, icon: <IconTable />,
}));
export const DEMO_RECORDS = [...MESSAGES, ...WORK];

const MESSAGES_BY_TOPIC: Array<{ words: string[]; ids: string[] }> = [
  { words: ['money', 'cost', 'costs', 'spending', 'finance', 'price', 'budget', 'expenses'], ids: ['m1', 'm4', 'm5'] },
  { words: ['trip', 'travel', 'retreat', 'venue', 'hotel', 'getaway', 'offsite'], ids: ['m6', 'm1'] },
  { words: ['release', 'ship', 'schedule', 'deadline', 'when', 'launch'], ids: ['m2', 'm5'] },
  { words: ['invoice', 'bill', 'paid', 'subscription', 'receipt'], ids: ['m4'] },
  { words: ['meeting', 'critique', 'feedback', 'ux', 'design'], ids: ['m3', 'm6'] },
  { words: ['database', 'archive', 'files', 'upgrade', 'migration'], ids: ['m5'] },
];

const SERVER_DELAY = 300;

export function searchByMeaning(query: string, { signal }: { signal: AbortSignal }): Promise<CommandItem[]> {
  const words = query.toLowerCase().split(/\s+/);
  const ids = [...new Set(MESSAGES_BY_TOPIC.filter((topic) => topic.words.some((word) => words.includes(word))).flatMap((topic) => topic.ids))];
  const found = ids.map((id) => MESSAGES.find((message) => message.id === id)!);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(found), SERVER_DELAY);
    signal.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason); });
  });
}
