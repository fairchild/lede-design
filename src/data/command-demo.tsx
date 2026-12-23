import type { CommandItem } from '@lede/blocks/command-palette';
import { IconGear, IconInbox, IconTable } from '@/icons';
import { initialMessages } from './inbox';
import { allWorkItems } from './work-items';

/* What the Search and commands guide searches: Daybook's messages, its work items and three commands. */

export const DEMO_COMMANDS: Array<CommandItem & { done: string }> = [
  { id: 'mark-read', title: 'Mark all messages read', keywords: ['unread', 'clear'], done: 'Marked every message read, for this demo only.' },
  { id: 'new-work', title: 'New work item', keywords: ['create', 'add', 'task'], done: 'Started a work item, for this demo only.' },
  { id: 'pause', title: 'Pause notifications for an hour', keywords: ['mute', 'quiet', 'do not disturb', 'snooze'], done: 'Paused notifications for an hour, for this demo only.' },
].map((c) => ({ ...c, group: 'Command', icon: <IconGear />, suggested: true }));

const MESSAGES: CommandItem[] = initialMessages.map((m, i) => ({
  id: m.id, title: m.subject, description: `${m.from}: ${m.preview}`, group: 'Message', href: `/app/inbox/${m.id}`, icon: <IconInbox />, suggested: i < 3,
}));
const WORK: CommandItem[] = allWorkItems.slice(0, 60).map((w) => ({
  id: w.id, title: w.title, description: `${w.id}, ${w.status.toLowerCase()}, ${w.assignee.name}`, group: 'Work item', href: `/app/work/${w.id}`, icon: <IconTable />,
}));
export const DEMO_RECORDS = [...MESSAGES, ...WORK];

/** Topics and the messages about them, best first: a hand-written stand-in for a search by meaning. */
const TOPICS: Array<{ words: string[]; ids: string[] }> = [
  { words: ['money', 'cost', 'costs', 'spending', 'finance', 'price', 'budget', 'expenses'], ids: ['m1', 'm4', 'm5'] },
  { words: ['trip', 'travel', 'retreat', 'venue', 'hotel', 'getaway', 'offsite'], ids: ['m6', 'm1'] },
  { words: ['release', 'ship', 'schedule', 'deadline', 'when', 'launch'], ids: ['m2', 'm5'] },
  { words: ['invoice', 'bill', 'paid', 'subscription', 'receipt'], ids: ['m4'] },
  { words: ['meeting', 'critique', 'feedback', 'ux', 'design'], ids: ['m3', 'm6'] },
  { words: ['database', 'archive', 'files', 'upgrade', 'migration'], ids: ['m5'] },
];

/** Answers after a server's kind of wait, and stops when the query changes. */
export function searchByMeaning(query: string, { signal }: { signal: AbortSignal }): Promise<CommandItem[]> {
  const words = query.toLowerCase().split(/\s+/);
  const ids = [...new Set(TOPICS.filter((t) => t.words.some((w) => words.includes(w))).flatMap((t) => t.ids))];
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(ids.map((id) => MESSAGES.find((m) => m.id === id)!).filter(Boolean)), 300);
    signal.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason); });
  });
}
