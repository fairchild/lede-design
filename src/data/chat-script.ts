import * as React from 'react';
import type { ChatMessageData, ChatPart, ChatSend, ChatStatus, ChatToolPart } from '@lede/blocks/chat';

/**
 * A stand-in for the AI SDK's `useChat()` that answers from a script, for the docs and the tests: the same messages,
 * status and callbacks, with replies that stream word by word, think, call tools, ask before acting and fail once.
 */

type Step =
  | { reasoning: string }
  | { text: string }
  | { tool: string; input: Record<string, unknown>; output?: unknown; error?: string; ask?: boolean; deniedText?: string };

interface Reply { match: RegExp; steps: Step[]; failsOnce?: boolean }

const WEEK = `You have **4 meetings** left this week, and Thursday afternoon is the busiest stretch.

| Day | Meeting | Time |
| --- | --- | ---: |
| Tue | Design review | 10:00 AM |
| Wed | 1:1 with Grace | 2:30 PM |
| Thu | Launch sync | 1:00 PM |
| Thu | Venue walkthrough | 3:30 PM |

Two things to know:

1. The launch sync and the walkthrough are back to back, so you'd go straight from one to the other.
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

See the [Chat guide](/blocks/chat) for tools and approvals.`;

const LEFT_THIS_WEEK = 'You have **4 meetings** left, and Thursday afternoon is the busiest: the launch sync runs straight into the venue walkthrough.';
const CALENDAR = { range: 'Tue Dec 8 – Fri Dec 11', calendar: 'Work' };

export const CHAT_SCRIPT: Reply[] = [
  // The Blocks page's preview question, so Retry and Edit there give the answer it started with.
  { match: /left on my calendar/i, steps: [{ tool: 'getCalendar', input: CALENDAR, output: { events: 4, busiest: 'Thursday afternoon' } }, { text: LEFT_THIS_WEEK }] },
  { match: /fail/i, failsOnce: true, steps: [{ text: 'This reply fails partway through the first time, so you can see the error state. Try again answers it in full.' }] },
  {
    match: /week|calendar|meeting/i,
    steps: [
      { reasoning: 'They want the rest of this week. I should read the calendar from today through Friday, then point out anything that clashes or that someone asked to move.' },
      { tool: 'getCalendar', input: { range: 'Tue Dec 8 – Fri Dec 11', calendar: 'Work' }, output: { events: 4, busiest: 'Thursday afternoon' } },
      { tool: 'searchMessages', input: { query: 'move 1:1' }, output: [{ from: 'Grace Hopper', subject: 'Can we move our 1:1 to Friday?' }] },
      { text: WEEK },
    ],
  },
  { match: /install|set ?up|code/i, steps: [{ text: INSTALL }] },
  {
    match: /archive|newsletter|clean/i,
    steps: [
      { tool: 'searchMessages', input: { query: 'newsletters older than a week' }, output: { found: 14 } },
      {
        tool: 'archiveMessages', input: { title: '14 newsletters older than a week', ids: ['n1', 'n2', '…'] }, ask: true,
        output: { archived: 14 }, deniedText: 'Okay, I left all 14 where they are.',
      },
      { text: 'Done. I archived **14 newsletters** older than a week, and you can find them under Archive.' },
    ],
  },
  { match: /.*/, steps: [{ text: 'I can tell you about your week, show how to install the chat, or clean up old newsletters. Ask me about one of those.' }] },
];

export const CHAT_SUGGESTIONS = ['How’s my week?', 'How do I install the chat?', 'Archive my old newsletters', 'Fail once'];

/** A finished exchange to start from, for a preview that shows a reply before anyone asks. */
export const CHAT_PREVIEW: ChatMessageData[] = [
  { id: 'preview-u1', role: 'user', parts: [{ type: 'text', text: 'What’s left on my calendar this week?' }] },
  {
    id: 'preview-a1',
    role: 'assistant',
    parts: [
      { type: 'tool-getCalendar', toolCallId: 'preview-call-1', state: 'output-available', input: CALENDAR, output: { events: 4, busiest: 'Thursday afternoon' } },
      { type: 'text', text: LEFT_THIS_WEEK, state: 'done' },
    ] as ChatPart[],
  },
];

let ids = 0;
const nextId = (prefix: string) => `${prefix}-${++ids}`;

/** Splits text into the chunks a model streams: a word and the space after it. */
const chunks = (text: string) => text.match(/\S+\s*|\s+/g) ?? [];

export interface ScriptedChatOptions {
  /** Milliseconds between chunks. 0 streams in one go, for tests. Default 28. */
  speed?: number;
  /** Messages to start from. */
  initial?: ChatMessageData[];
}

/** `useChat()` over `CHAT_SCRIPT`. */
export function useScriptedChat({ speed = 28, initial = [] }: ScriptedChatOptions = {}) {
  const [messages, setMessages] = React.useState<ChatMessageData[]>(initial);
  const [status, setStatus] = React.useState<ChatStatus>('ready');
  const [error, setError] = React.useState<Error>();
  const run = React.useRef(0);
  const failed = React.useRef(new Set<RegExp>());
  const approvals = React.useRef(new Map<string, (approved: boolean) => void>());
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const answer = async (question: string) => {
    const mine = ++run.current;
    const alive = () => run.current === mine;
    const reply = CHAT_SCRIPT.find((r) => r.match.test(question))!;
    setError(undefined);
    setStatus('submitted');
    await wait(speed ? 500 : 0);
    if (!alive()) return;
    const id = nextId('a');
    // The reply's parts as they stand; each change copies them into the message.
    const parts: ChatPart[] = [];
    const commit = () => { const now = parts.map((p) => ({ ...p })); setMessages((all) => all.map((m) => (m.id === id ? { ...m, parts: now } : m))); };
    setMessages((all) => [...all, { id, role: 'assistant', parts: [] }]);
    setStatus('streaming');
    const failNow = reply.failsOnce && !failed.current.has(reply.match);
    for (const step of reply.steps) {
      if ('reasoning' in step || 'text' in step) {
        const full = 'reasoning' in step ? step.reasoning : step.text;
        const part = { type: 'reasoning' in step ? 'reasoning' : 'text', text: '', state: 'streaming' } as ChatPart & { text: string; state: string };
        parts.push(part);
        const pieces = chunks(full);
        for (let i = 0; i < pieces.length; i++) {
          if (!alive()) return;
          part.text += pieces[i];
          if (failNow && i > pieces.length / 2) {
            failed.current.add(reply.match);
            commit();
            setError(new Error('The connection dropped partway through the reply.'));
            setStatus('error');
            return;
          }
          if (speed) { commit(); await wait(speed); }
        }
        part.text = full;
        part.state = 'done';
        commit();
        continue;
      }
      const tool: ChatToolPart = { type: `tool-${step.tool}`, toolCallId: nextId('call'), state: 'input-available', input: step.input };
      parts.push(tool);
      commit();
      await wait(speed ? 700 : 0);
      if (!alive()) return;
      if (step.ask) {
        const approvalId = nextId('approval');
        tool.state = 'approval-requested';
        tool.approval = { id: approvalId };
        commit();
        setStatus('ready');
        const approved = await new Promise<boolean>((resolve) => approvals.current.set(approvalId, resolve));
        if (!alive()) return;
        tool.state = 'approval-responded';
        tool.approval = { id: approvalId, approved };
        commit();
        setStatus('streaming');
        await wait(speed ? 500 : 0);
        if (!alive()) return;
        if (!approved) {
          tool.state = 'output-denied';
          parts.push({ type: 'text', text: step.deniedText ?? 'Okay, I won’t.', state: 'done' } as ChatPart);
          commit();
          setStatus('ready');
          return;
        }
      }
      if (step.error) { tool.state = 'output-error'; tool.errorText = step.error; } else { tool.state = 'output-available'; tool.output = step.output; }
      commit();
    }
    if (alive()) setStatus('ready');
  };

  const sendMessage = ({ text, files, messageId }: ChatSend) => {
    const parts: ChatPart[] = [
      ...Array.from(files ?? []).map((f) => ({ type: 'file', mediaType: f.type || 'application/octet-stream', url: URL.createObjectURL(f), filename: f.name }) as ChatPart),
      { type: 'text', text },
    ];
    setMessages((all) => {
      const at = messageId ? all.findIndex((m) => m.id === messageId) : -1;
      const kept = at >= 0 ? all.slice(0, at) : all;
      return [...kept, { id: messageId ?? nextId('u'), role: 'user', parts }];
    });
    void answer(text);
  };

  const stop = () => {
    run.current++;
    setMessages((all) => all.map((m, i) => (i === all.length - 1 ? { ...m, parts: m.parts.map((p) => ('state' in p && p.state === 'streaming' ? { ...p, state: 'done' } as ChatPart : p)) } : m)));
    setStatus('ready');
  };

  const regenerate = ({ messageId }: { messageId?: string } = {}) => {
    let question = '';
    setMessages((all) => {
      const cut = messageId ? all.findIndex((m) => m.id === messageId) : all.length - 1;
      const kept = all.slice(0, all[cut]?.role === 'assistant' ? cut : all.length);
      const q = [...kept].reverse().find((m) => m.role === 'user');
      question = q ? q.parts.map((p) => ('text' in p ? p.text : '')).join(' ') : '';
      return kept;
    });
    queueMicrotask(() => void answer(question));
  };

  const addToolApprovalResponse = ({ id, approved }: { id: string; approved: boolean }) => {
    approvals.current.get(id)?.(approved);
    approvals.current.delete(id);
  };

  return { messages, status, error, sendMessage, stop, regenerate, addToolApprovalResponse };
}
