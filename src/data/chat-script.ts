import { latestQuestion, messageText, type ChatMessageData } from '@lede/blocks/chat-messages';

/** What a reply does, in order: thinks, says something, or uses a tool, which can ask the person first. */
export type Step =
  | { reasoning: string }
  | { text: string }
  | { tool: string; input: Record<string, unknown>; output: unknown; deniedText?: string };

export interface Reply {
  match: RegExp;
  steps: Step[];
  dropsConnectionOnce?: boolean;
  /** What to offer next, in place of the opening suggestions. */
  next?: string[];
}

const WEEK = `You have **4 meetings** left this week, and Thursday afternoon is the busiest stretch.

| Day | Meeting | Time |
| --- | --- | ---: |
| Tue | Design review | 10:00 – 11:00 AM |
| Wed | 1:1 with Grace | 2:30 – 3:00 PM |
| Thu | Launch sync | 1:00 – 2:30 PM |
| Thu | Venue walkthrough | 2:30 – 3:30 PM |

Two things to know:

1. The launch sync and the walkthrough are **back to back**, so you’d go straight from one to the other.
2. Grace asked to move your 1:1 to *Friday* if you can.`;

const INSTALL = `Add the registry once, then the chat block:

\`\`\`bash
npx shadcn@latest registry add @lede=https://lede.cloudcompute.com/r/{name}.json
npx shadcn@latest add @lede/chat
\`\`\`

Then pass it what \`useChat()\` returns:

\`\`\`tsx
const { messages, status, error, sendMessage, stop, regenerate } = useChat();
return <Chat messages={messages} status={status} error={error} onSend={sendMessage} onStop={stop} onRetry={regenerate} />;
\`\`\`

The Chat guide covers tools and approvals.`;

const LEFT_THIS_WEEK = 'You have **4 meetings** left, and Thursday afternoon is the busiest: the launch sync runs straight into the venue walkthrough.';
const READ_CALENDAR = { tool: 'getCalendar', input: { range: 'Tue Dec 8 – Fri Dec 11', calendar: 'Work' }, output: { events: 4, busiest: 'Thursday afternoon' } };

const ASK_WEEK = 'How’s my week?';
const ASK_MOVE = 'Move my 1:1 to Friday';
const ASK_ARCHIVE = 'Archive my old newsletters';
const ASK_INSTALL = 'How do I install the chat?';
const ASK_DROP = 'Lose the connection';

export const CHAT_SUGGESTIONS = [ASK_WEEK, ASK_ARCHIVE, ASK_INSTALL, ASK_DROP];

const REPLIES: Reply[] = [
  { match: /left on my calendar/i, steps: [READ_CALENDAR, { text: LEFT_THIS_WEEK }] },
  {
    match: /lose the connection/i,
    dropsConnectionOnce: true,
    steps: [{ text: 'This reply drops partway through the first time, so you can see how a failure looks. Try again answers it in full.' }],
  },
  { match: /\b(don[’']t|do not|never)\b.*\b(archive|move|delete|touch)\b/i, steps: [{ text: 'Okay, I’ll leave everything where it is.' }] },
  {
    match: /\b(move|reschedule|push)\b.*\b(1:1|one.on.one|grace|meeting)\b/i,
    next: [ASK_ARCHIVE, ASK_WEEK, ASK_INSTALL],
    steps: [
      { tool: 'findFreeTime', input: { query: 'Friday, for you and Grace' }, output: { free: ['10:00 AM', '3:00 PM'] } },
      {
        tool: 'moveMeeting',
        input: { title: '1:1 with Grace to Friday at 10:00 AM', from: 'Wed 2:30 PM', to: 'Fri 10:00 AM' },
        output: { moved: true, told: ['Grace Hopper'] },
        deniedText: 'Okay, your 1:1 stays on Wednesday at 2:30 PM.',
      },
      { text: 'Done. Your 1:1 with Grace is now **Friday at 10:00 AM**, and she has the new invite.' },
    ],
  },
  {
    match: /archive|newsletter|clean ?(up|out)/i,
    next: [ASK_WEEK, ASK_MOVE, ASK_INSTALL],
    steps: [
      { tool: 'searchMessages', input: { query: 'newsletters older than a week' }, output: { found: 14 } },
      {
        tool: 'archiveMessages',
        input: { title: '14 newsletters older than a week', ids: ['n1', 'n2', '…'] },
        output: { archived: 14 },
        deniedText: 'Okay, I left all 14 where they are.',
      },
      { text: 'Done. I archived **14 newsletters** older than a week, and you can find them under Archive.' },
    ],
  },
  {
    match: /\b(my|this) (week|day)\b|calendar|schedule|agenda|meetings?\b|\bbusy\b/i,
    next: [ASK_MOVE, ASK_ARCHIVE, ASK_INSTALL],
    steps: [
      { reasoning: 'They want the rest of this week. I should read the calendar from today through Friday, then point out anything that clashes or that someone asked to move.' },
      READ_CALENDAR,
      { tool: 'searchMessages', input: { query: 'move 1:1' }, output: [{ from: 'Grace Hopper', subject: 'Can we move our 1:1 to Friday?' }] },
      { text: WEEK },
    ],
  },
  { match: /\binstall|\bset ?up\b|\bshadcn\b/i, next: [ASK_WEEK, ASK_ARCHIVE, ASK_DROP], steps: [{ text: INSTALL }] },
  { match: /\b(thanks|thank you|cheers|great|perfect)\b/i, steps: [{ text: 'You’re welcome. I’m here if anything else moves.' }] },
  { match: /^\s*(hi|hey|hello|good (morning|afternoon|evening))\b/i, steps: [{ text: 'Hi! I can look at your week, move a meeting or clear out old newsletters. Where should we start?' }] },
];

const FALLBACK: Reply = {
  match: /./,
  steps: [{ text: 'I’m a scripted demo, so I only know a few things:\n\n- how your **week** looks, and moving your 1:1\n- archiving your old **newsletters**\n- **installing** this chat in your own app\n\nPick one below, or ask in your own words.' }],
};

const fileReply = (names: string[]): Reply => ({
  match: /./,
  steps: [{ text: `I got **${names.join('**, **')}**. This demo can’t open files, and a real assistant would read ${names.length > 1 ? 'them' : 'it'} here.` }],
});

export function replyTo(question: ChatMessageData): Reply {
  const text = messageText(question);
  const fileNames = question.parts.flatMap((part) => ('filename' in part && part.filename ? [part.filename] : []));
  if (fileNames.length) return fileReply(fileNames);
  return REPLIES.find((reply) => reply.match.test(text)) ?? FALLBACK;
}

export function suggestionsAfter(messages: ChatMessageData[]) {
  const question = latestQuestion(messages);
  return (question && replyTo(question).next) ?? CHAT_SUGGESTIONS;
}

/** A finished exchange to start from, for a preview that shows a reply before anyone asks. */
export const CHAT_PREVIEW: ChatMessageData[] = [
  { id: 'preview-question', role: 'user', parts: [{ type: 'text', text: 'What’s left on my calendar this week?' }] },
  {
    id: 'preview-reply',
    role: 'assistant',
    parts: [
      { type: 'tool-getCalendar', toolCallId: 'preview-call', state: 'output-available', input: READ_CALENDAR.input, output: READ_CALENDAR.output },
      { type: 'text', text: LEFT_THIS_WEEK, state: 'done' },
    ],
  },
];
