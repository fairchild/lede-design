import * as React from 'react';
import { Collapsible } from '@base-ui/react/collapsible';
import { Avatar } from '../avatar';
import { Button } from '../button';
import { CodeBlock } from '../code-block';
import { StatusText, type StatusTone } from '../status-text';
import { cn, withLabels } from '../cn';
import { ChatMarkdown } from './chat-markdown';

// ---- Messages ---------------------------------------------------------------------------------------------------------
// These shapes are the AI SDK's `UIMessage` parts, written out so Chat needs no `ai` package: `useChat()`'s messages
// pass straight in, and so does any other source that writes the same shapes.

/** Where a chat stands, as `useChat()` reports it: `'submitted'` until the reply's first part, then `'streaming'`. */
export type ChatStatus = 'ready' | 'submitted' | 'streaming' | 'error';

export interface ChatTextPart { type: 'text'; text: string; state?: 'streaming' | 'done' }
export interface ChatReasoningPart { type: 'reasoning'; text: string; state?: 'streaming' | 'done' }
/** Where a tool call stands, as the AI SDK names it. */
export type ChatToolState =
  | 'input-streaming' | 'input-available' | 'approval-requested' | 'approval-responded'
  | 'output-available' | 'output-error' | 'output-denied';
/** A tool call: `tool-<name>` for a typed tool, `dynamic-tool` with `toolName` for any other. */
export interface ChatToolPart {
  type: `tool-${string}` | 'dynamic-tool';
  toolCallId: string;
  toolName?: string;
  state: ChatToolState;
  input?: unknown;
  output?: unknown;
  errorText?: string;
  approval?: { id: string; approved?: boolean; reason?: string };
}
export interface ChatFilePart { type: 'file'; mediaType: string; url: string; filename?: string }
export interface ChatSourcePart { type: 'source-url'; sourceId: string; url: string; title?: string }
/** One part of a message. Parts Chat doesn't draw, such as `data-*` parts, go to `renderPart`. */
export type ChatPart = ChatTextPart | ChatReasoningPart | ChatToolPart | ChatFilePart | ChatSourcePart | { type: string };

export interface ChatMessageData {
  /** Unique in the conversation; keys the message. */
  id: string;
  role: 'system' | 'user' | 'assistant';
  parts: ChatPart[];
  metadata?: unknown;
}

export const isTextPart = (p: ChatPart): p is ChatTextPart => p.type === 'text';
export const isReasoningPart = (p: ChatPart): p is ChatReasoningPart => p.type === 'reasoning';
export const isToolPart = (p: ChatPart): p is ChatToolPart => p.type === 'dynamic-tool' || p.type.startsWith('tool-');
export const isFilePart = (p: ChatPart): p is ChatFilePart => p.type === 'file';
export const isSourcePart = (p: ChatPart): p is ChatSourcePart => p.type === 'source-url';

/** The first sentence of a reply's first paragraph, with Markdown's marks taken out, as the status line reads it. */
const firstSentence = (text: string) => {
  const para = text.split(/\n\s*\n|\n(?=\s*(?:[-*+]|\d+[.)]|#|>|```|\|))/)[0] ?? '';
  const plain = para.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`#>|]/g, '').replace(/\s+/g, ' ').trim();
  return plain.split(/(?<=[.!?:])\s/)[0] ?? '';
};

/** A message's words, its text parts joined, as Copy takes them. */
export const messageText = (m: ChatMessageData) => m.parts.filter(isTextPart).map((p) => p.text.trim()).filter(Boolean).join('\n\n');

// ---- Tools ------------------------------------------------------------------------------------------------------------

/** The verbs coding agents' common tools read as. Any other tool shows its own name in words. */
const VERBS: Record<string, string> = {
  read: 'Read', edit: 'Edited', multiedit: 'Edited', write: 'Wrote', bash: 'Ran', grep: 'Searched', glob: 'Listed',
  ls: 'Listed', task: 'Delegated', todowrite: 'Planned', webfetch: 'Fetched', websearch: 'Searched the web for',
};
/** Input keys that name what a call acts on, most telling first. */
const SUBJECT_KEYS = ['file_path', 'notebook_path', 'path', 'command', 'pattern', 'url', 'query', 'description', 'title', 'name', 'id'];

export const toolName = (part: ChatToolPart) => part.toolName ?? part.type.replace(/^tool-/, '');
const words = (name: string) => {
  const spaced = name.replace(/[_-]+/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').trim().toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

/** What a tool call did, in words: a verb and what it acted on, such as “Read RELEASING.md”. */
export function describeTool(part: ChatToolPart): { verb: string; subject?: string } {
  const name = toolName(part);
  const verb = VERBS[name.toLowerCase()] ?? words(name);
  const input = part.input && typeof part.input === 'object' ? (part.input as Record<string, unknown>) : undefined;
  const key = input && SUBJECT_KEYS.find((k) => typeof input[k] === 'string' && (input[k] as string).trim());
  const subject = key ? (input![key] as string).split('\n')[0] : undefined;
  return { verb, subject: subject && subject.length > 80 ? `${subject.slice(0, 79)}…` : subject };
}

const asText = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value, null, 2) ?? '');

// ---- Labels -----------------------------------------------------------------------------------------------------------

/** Chat's own words. Override any of them through `labels`; the rest stay English. */
export interface ChatLabels {
  /** Names the scrolling conversation. */
  conversation: string;
  /** The composer's label, read by assistive tech, and its placeholder's start. */
  message: string;
  /** How the composer's keys work, read after its label. */
  keys: string;
  send: string;
  stop: string;
  attach: string;
  /** Names the button that takes an attached file off the message. */
  remove: (file: string) => string;
  /** Who the person is, as each of their messages' heading. */
  you: string;
  /** Shown while the reply hasn't begun. */
  thinking: string;
  replying: (assistant: string) => string;
  replied: (assistant: string, firstSentence: string) => string;
  stopped: string;
  failed: string;
  /** Says why the latest reply failed, beside Try again and in what's announced. */
  failedBecause: (reason: string) => string;
  tryAgain: string;
  copy: string;
  copied: string;
  retry: string;
  edit: string;
  /** Above the composer while the person edits an earlier message. */
  editing: string;
  cancel: string;
  /** The button that comes back to the end of the conversation after the person scrolled away. */
  latest: string;
  /** A reasoning part's trigger while the model thinks, then after. */
  reasoningLive: string;
  reasoningDone: (seconds?: number) => string;
  sources: string;
  /** A tool call's state in words, after its verb. */
  tool: Record<'preparing' | 'running' | 'waiting' | 'needsYou' | 'unanswered' | 'allowed' | 'done' | 'failed' | 'denied', string>;
  allow: string;
  deny: string;
  /** Asks the person to allow a tool call, such as “Allow Ran npm test?”. */
  allowQuestion: (call: string) => string;
  /** Names the list of suggested prompts. */
  suggestions: string;
  /** Says a message waits for the reply that streams. */
  held: (text: string) => string;
  /** Says a message waits in place of one that waited before. */
  heldInstead: (text: string, before: string) => string;
  /** Says the person canceled a waiting message. */
  canceled: (text: string) => string;
  /** Says a waiting message waits for its own button, since the person has typed in the composer. */
  ready: (text: string) => string;
  /** The button that sends a waiting message. */
  sendHeld: (text: string) => string;
}

export const chatLabels: ChatLabels = {
  conversation: 'Conversation',
  message: 'Message',
  keys: 'Enter sends, and Shift+Enter starts a new line.',
  send: 'Send',
  stop: 'Stop',
  attach: 'Attach files',
  remove: (file) => `Remove ${file}`,
  you: 'You',
  thinking: 'Thinking…',
  replying: (a) => `${a} is replying.`,
  replied: (a, s) => (s ? `${a} replied: ${s}` : `${a} replied.`),
  stopped: 'You stopped this reply.',
  failed: 'This reply failed.',
  failedBecause: (reason) => `The reply failed: ${reason}`,
  tryAgain: 'Try again',
  copy: 'Copy',
  copied: 'Copied',
  retry: 'Retry',
  edit: 'Edit',
  editing: 'Editing your message. Send replaces it and the replies after it.',
  cancel: 'Cancel',
  latest: 'Jump to latest',
  reasoningLive: 'Thinking',
  reasoningDone: (s) => (s ? `Thought for ${s} ${s === 1 ? 'second' : 'seconds'}` : 'Reasoning'),
  sources: 'Sources',
  tool: { preparing: 'Preparing', running: 'Running', waiting: 'Waiting', needsYou: 'Needs you', unanswered: 'Not answered', allowed: 'Allowed', done: 'Done', failed: 'Failed', denied: 'Denied' },
  allow: 'Allow',
  deny: 'Deny',
  allowQuestion: (call) => `Allow ${call}?`,
  suggestions: 'Suggestions',
  held: (t) => `Next, once this reply ends: “${t}”.`,
  heldInstead: (t, before) => `Next, once this reply ends: “${t}”, in place of “${before}”.`,
  canceled: (t) => `You canceled “${t}”.`,
  ready: (t) => `“${t}” is ready to send, and your message stays in the composer.`,
  sendHeld: (t) => `Send “${t}”`,
};

// ---- Props ------------------------------------------------------------------------------------------------------------

/** What the composer sends: the words, the files attached and, for an edit, the message it replaces. */
export interface ChatSend {
  text: string;
  files?: FileList;
  /** Set when the person edited an earlier message: `useChat()`'s `sendMessage` replaces it and drops what follows. */
  messageId?: string;
}

export interface ChatProps {
  /** The conversation, oldest first: `useChat()`'s `messages`. */
  messages: ChatMessageData[];
  /** `useChat()`'s `status`. While it's `'submitted'` or `'streaming'` the composer's Send is Stop. */
  status: ChatStatus;
  /** What went wrong, when `status` is `'error'`: `useChat()`'s `error`. Its message shows beside Try again. */
  error?: Error;
  /**
   * Sends the composer's message. Pass `useChat()`'s `sendMessage`. With no `onSend` there's no composer. A message
   * sent while a reply streams waits for it to end, says so above the composer, and Escape cancels it.
   */
  onSend?: (message: ChatSend) => unknown;
  /** Stops the reply. Pass `useChat()`'s `stop`. */
  onStop?: () => unknown;
  /** Asks for a reply again, the last one or `messageId`. Pass `useChat()`'s `regenerate`. It adds Retry and Try again. */
  onRetry?: (options: { messageId?: string }) => unknown;
  /** Answers a tool call that waits for the person. Pass `useChat()`'s `addToolApprovalResponse`. */
  onApproval?: (response: { id: string; approved: boolean }) => unknown;
  /** Who answers, by name, as each reply's heading and in what's announced. Default “Assistant”. */
  assistant?: string;
  /** The assistant's picture. Its initial shows when there's none. */
  assistantAvatar?: string;
  /** When a message was sent or began, for the time after its heading. */
  time?: (message: ChatMessageData) => Date | undefined;
  /** Shown while the conversation is empty: a heading and a sentence, or anything else. */
  empty?: React.ReactNode;
  /** Prompts to offer while the conversation is empty. A press sends one. */
  suggestions?: string[];
  /** Whether the suggestions stay under the conversation after it starts, while no reply streams. Default `false`. */
  keepSuggestions?: boolean;
  /**
   * Draws a part Chat doesn't, such as a `data-*` part, or draws any part, a tool call's included, in place of Chat.
   * Return `undefined` to leave it to Chat and `null` to draw nothing. `live` is whether the message still streams.
   */
  renderPart?: (part: ChatPart, message: ChatMessageData, state: { live: boolean }) => React.ReactNode | undefined;
  /** Draws more under a message's parts, such as notes on what the person did in it, or how a reply was made. */
  renderAfter?: (message: ChatMessageData, state: { live: boolean }) => React.ReactNode;
  /**
   * Why a reply that streamed to its end failed all the same, such as one with nothing to show; `undefined` when it
   * didn't. Chat marks it as failed, says why and offers Try again, as it does for an error.
   */
  failure?: (message: ChatMessageData) => string | undefined;
  /**
   * A question to send from elsewhere, such as a link. It goes once for each new `key`: at once, or after the reply
   * that streams, as a message sent then would.
   */
  ask?: { text: string; key: number | string };
  /** Whether focus starts in the composer, for a page that is the chat. Default `false`. */
  autoFocus?: boolean;
  /** Whether the composer takes files, and which: `true`, or an `accept` list such as `'image/*,.pdf'`. Default `false`. */
  attachments?: boolean | string;
  /** The composer's text, to fill it from elsewhere. Pair it with `onDraftChange`. */
  draft?: string;
  onDraftChange?: (draft: string) => void;
  /** Level of each message's heading, its author. Default 2, under a page's h1. */
  headingLevel?: 2 | 3 | 4 | 5;
  /** Words to use in place of the English defaults in `chatLabels`. */
  labels?: Partial<ChatLabels>;
  /** Classes for the outer `<div>`. */
  className?: string;
}

// ---- Scroll -----------------------------------------------------------------------------------------------------------

/** How the conversation moves while a reply streams: hold the question at the top, follow the reply's end, or stay put. */
type Follow = 'anchor' | 'end' | 'off';
/** How much of the turn before stays in view above a question held at the top, in px. */
const PEEK = 16;
/** How far from the end before Jump to latest shows, in px. */
const NEAR_END = 48;
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

/**
 * Holds a new question near the top while its reply streams in below it, then follows the reply's end once it outgrows
 * the window. Any scroll the person makes, by wheel, touch, keys or the scrollbar, stops it until the next question.
 * A spacer after the last message keeps the room the question needs at the top, so nothing jumps as the reply grows.
 */
function useConversationScroll(messages: ChatMessageData[], busy: boolean, sends: number) {
  const viewport = React.useRef<HTMLElement>(null);
  const spacer = React.useRef<HTMLDivElement>(null);
  const follow = React.useRef<Follow>('off');
  const placed = React.useRef<number | null>(null);
  const [away, setAway] = React.useState(false);
  const lastQuestion = [...messages].reverse().find((m) => m.role === 'user')?.id;
  const seen = React.useRef<string | undefined>(undefined);
  const sent = React.useRef(sends);
  const mounted = React.useRef(false);

  const place = (top: number) => {
    const el = viewport.current!;
    el.scrollTop = top;
    placed.current = el.scrollTop;
  };
  const contentEnd = () => viewport.current!.scrollHeight - (spacer.current?.offsetHeight ?? 0);

  React.useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    if (!mounted.current) {
      // A conversation that opens with messages opens at its end.
      mounted.current = true;
      seen.current = lastQuestion;
      place(el.scrollHeight);
      return;
    }
    // A new question, or one edited in place under the same id, is held at the top while its reply comes in.
    if ((lastQuestion && lastQuestion !== seen.current) || sends !== sent.current) {
      seen.current = lastQuestion;
      sent.current = sends;
      follow.current = 'anchor';
    }
    const question = lastQuestion ? el.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(lastQuestion)}"]`) : null;
    if (follow.current === 'anchor' && question && spacer.current) {
      const top = Math.max(0, question.offsetTop - PEEK);
      const below = contentEnd() - top;
      spacer.current.style.height = `${Math.max(0, el.clientHeight - below)}px`;
      if (below > el.clientHeight && busy) follow.current = 'end';
      else place(top);
    }
    if (follow.current === 'end') place(contentEnd() - el.clientHeight);
    // Once the reply ends the view stays where it is, so opening a step after doesn't pull it to the end.
    if (!busy && follow.current === 'end') follow.current = 'off';
  });

  // The person's own scrolling stops the follow; a scroll the follow made itself is told apart by where it left the view.
  React.useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const stop = () => { follow.current = 'off'; };
    const onKey = (e: KeyboardEvent) => { if (SCROLL_KEYS.has(e.key) && e.target === el) stop(); };
    const onScroll = () => {
      if (placed.current !== null && Math.abs(el.scrollTop - placed.current) > 1) stop();
      setAway(contentEnd() - el.scrollTop - el.clientHeight > NEAR_END);
    };
    el.addEventListener('wheel', stop, { passive: true });
    el.addEventListener('touchmove', stop, { passive: true });
    el.addEventListener('keydown', onKey);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('wheel', stop);
      el.removeEventListener('touchmove', stop);
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Content that grows without a render, such as a picture that loads, keeps the follow where it was.
  React.useEffect(() => {
    const el = viewport.current;
    const content = el?.firstElementChild;
    if (!el || !content) return;
    const observer = new ResizeObserver(() => {
      if (follow.current === 'end') place(contentEnd() - el.clientHeight);
      setAway(contentEnd() - el.scrollTop - el.clientHeight > NEAR_END);
    });
    observer.observe(content);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const toEnd = () => {
    const el = viewport.current;
    if (!el) return;
    follow.current = busy ? 'end' : 'off';
    place(contentEnd() - el.clientHeight);
    setAway(false);
  };
  return { viewport, spacer, away, toEnd };
}

// ---- Chat -------------------------------------------------------------------------------------------------------------

/** A message held while a reply streams, to send once it ends. `ready` once it waits for its own button instead. */
interface Held { text: string; files?: FileList; ready?: boolean }

/**
 * A conversation with an assistant and the composer under it, for `useChat()` or any source of the same message
 * shapes. Replies show Markdown, reasoning, tool calls with Allow and Deny, files and sources as they stream. The
 * conversation scrolls in its own region and fills the height its parent gives it.
 */
export function Chat(props: ChatProps) {
  const {
    messages, status, error, onSend, onStop, onRetry, onApproval, assistant = 'Assistant', assistantAvatar, time, empty,
    suggestions, keepSuggestions = false, renderPart, renderAfter, failure, ask, autoFocus = false, attachments = false,
    headingLevel = 2, className,
  } = props;
  const l = withLabels(chatLabels, props.labels);
  const busy = status === 'submitted' || status === 'streaming';
  const last = messages.at(-1);
  const [sends, setSends] = React.useState(0);
  const { viewport, spacer, away, toEnd } = useConversationScroll(messages, busy, sends);
  const composer = React.useRef<HTMLTextAreaElement>(null);
  const focusComposer = () => composer.current?.focus();

  // How each reply ended early, by its id. A reply stopped or failed before it began has no message of its own, so
  // its ending sits on the question. Each mark stays after the next question; only a retry clears it.
  const [endings, setEndings] = React.useState<Record<string, 'stopped' | 'failed'>>({});
  const mark = (id: string, ending: 'stopped' | 'failed') => setEndings((prev) => (prev[id] === ending ? prev : { ...prev, [id]: ending }));
  const reply = last?.role === 'assistant' ? last : undefined;
  // A reply the person stopped is theirs, not a failure, however little it holds; Stop before it began marked its question.
  const stoppedReply = !!reply && (endings[reply.id] === 'stopped' || endings[messages.at(-2)?.id ?? ''] === 'stopped');
  const why = status === 'ready' && reply && !stoppedReply ? failure?.(reply) : undefined;
  const failedNow = status === 'error' || !!why ? last?.id : undefined;
  const reason = status === 'error' ? error?.message : why;
  React.useEffect(() => { if (failedNow) mark(failedNow, 'failed'); }, [failedNow]);

  const stop = () => {
    if (last) mark(last.id, 'stopped');
    void onStop?.();
    focusComposer();
  };
  const retry = (messageId?: string) => {
    if (last) setEndings(({ [last.id]: _, ...rest }) => rest);
    focusComposer();
    void onRetry?.(messageId ? { messageId } : {});
  };

  const [ownDraft, setOwnDraft] = React.useState('');
  const draft = props.draft ?? ownDraft;
  const setDraft = (text: string) => { if (props.draft === undefined) setOwnDraft(text); props.onDraftChange?.(text); };
  const [editing, setEditing] = React.useState<string>();

  // A message sent while a reply streams waits for it to end, then goes. A later one takes its place, and Escape
  // cancels it. If the person has typed in the composer by then, it waits for a press of its own button, and their
  // text stays. `note` says each change, in sight and to assistive tech.
  const [held, setHeld] = React.useState<Held>();
  const [note, setNote] = React.useState('');
  const hold = (text: string, files?: FileList) => {
    setHeld({ text, files });
    setNote(held && held.text !== text ? l.heldInstead(text, held.text) : l.held(text));
  };
  const cancelHeld = () => {
    if (!held) return false;
    setHeld(undefined);
    setNote(l.canceled(held.text));
    focusComposer();
    return true;
  };

  /**
   * Sends now or, while a reply streams, holds. `replace` drops a held message that waits for its button. Only the
   * composer's own send replaces the message being edited (`edit`); a suggestion, `ask` or a held message adds a new one.
   */
  const send = (text: string, files?: FileList, { replace = false, edit = false } = {}) => {
    if (!onSend || (!text.trim() && !files?.length)) return false;
    const replacing = edit ? editing : undefined;
    if (busy) {
      if (replacing) return false;
      hold(text.trim(), files);
      return true;
    }
    void onSend({ text: text.trim(), ...(files?.length ? { files } : {}), ...(replacing ? { messageId: replacing } : {}) });
    if (replacing) {
      // The edited question gets a new reply, so how its last one ended no longer applies.
      setEndings(({ [replacing]: _, ...rest }) => rest);
      setEditing(undefined);
    }
    setSends((n) => n + 1);
    if (held?.ready && !replace && held.text !== text.trim()) {
      setHeld({ text: held.text, files: held.files });
      setNote(l.held(held.text));
    } else {
      setHeld(undefined);
      setNote('');
    }
    return true;
  };

  // It goes as the reply it waited on ends, and only then: a send whose status turns busy a render late can't take it early.
  const heldBusy = React.useRef(busy);
  React.useEffect(() => {
    const ended = heldBusy.current && !busy;
    heldBusy.current = busy;
    if (!ended || !held || held.ready) return;
    if (!draft.trim()) { send(held.text, held.files); return; }
    setHeld({ ...held, ready: true });
    setNote(l.ready(held.text));
  });

  // A question from elsewhere, such as a link, goes once per key: now, or after the reply that streams.
  const asked = React.useRef<number | string | undefined>(undefined);
  React.useEffect(() => {
    if (!ask || asked.current === ask.key) return;
    asked.current = ask.key;
    if (!ask.text.trim()) return;
    if (busy) hold(ask.text.trim());
    else send(ask.text, undefined, { replace: true });
  });

  // A cancel's note lasts while the reply it waited on streams.
  const noteBusy = React.useRef(busy);
  React.useEffect(() => {
    if (noteBusy.current && !busy && !held) setNote('');
    noteBusy.current = busy;
  });

  // A control that held focus can leave as the reply ends, such as Stop or Try again. Focus then goes to the composer,
  // where the person acts next, so it never falls to `<body>`. With `autoFocus` it starts there too.
  React.useEffect(() => { if (autoFocus) focusComposer(); }, []);
  const settled = React.useRef({ busy, failedNow });
  React.useEffect(() => {
    const changed = settled.current.busy !== busy || settled.current.failedNow !== failedNow;
    settled.current = { busy, failedNow };
    if (changed && !busy && (document.activeElement === document.body || !document.activeElement)) focusComposer();
  }, [busy, failedNow]);

  const edit = (message: ChatMessageData) => {
    setEditing(message.id);
    setDraft(messageText(message));
    requestAnimationFrame(() => { const el = composer.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
  };

  // What the status line says: the reply starting, how it ended, or why it failed.
  const [said, setSaid] = React.useState('');
  const wasBusy = React.useRef(busy);
  const wasFailed = React.useRef<string | undefined>(undefined);
  const asking = reply?.parts.find((p): p is ChatToolPart => isToolPart(p) && p.state === 'approval-requested');
  React.useEffect(() => {
    if (busy && !wasBusy.current) setSaid(l.replying(assistant));
    if (failedNow && wasFailed.current !== failedNow) setSaid(reason ? l.failedBecause(reason) : l.failed);
    else if (!busy && wasBusy.current && !failedNow && last) {
      // A reply that waits for an Allow or a Deny hasn't ended: it asks.
      if (asking) { const { verb, subject } = describeTool(asking); setSaid(l.allowQuestion(subject ? `${verb}: ${subject}` : verb)); }
      else if (endings[last.id] === 'stopped') setSaid(l.stopped);
      else if (reply) setSaid(l.replied(assistant, firstSentence(messageText(reply))));
    }
    wasBusy.current = busy;
    wasFailed.current = failedNow;
  });

  // Jump to latest leaves once the view reaches the end, as a reply's follow can bring it there with focus on it.
  const wasAway = React.useRef(away);
  React.useLayoutEffect(() => {
    const left = wasAway.current && !away;
    wasAway.current = away;
    if (left && (document.activeElement === document.body || !document.activeElement)) focusComposer();
  }, [away]);

  const lastAssistant = reply?.id;
  const offer = suggestions?.length && onSend
    ? (
      <ul className="ld-chat-suggestions" aria-label={l.suggestions}>
        {suggestions.map((s) => <li key={s}><Button size="sm" variant="tinted" onClick={() => { send(s); focusComposer(); }}>{s}</Button></li>)}
      </ul>
    )
    : null;

  return (
    <div className={cn('ld-chat', className)} data-status={status}>
      <section ref={viewport} aria-label={l.conversation} tabIndex={0} className="ld-chat-viewport">
        <div className="ld-chat-content">
          {messages.length ? (
            <div className="ld-chat-messages">
              {messages.map((m) => m.role === 'system' ? null : (
                <ChatMessage
                  key={m.id}
                  message={m}
                  author={m.role === 'user' ? l.you : assistant}
                  avatar={m.role === 'assistant' ? <Avatar name={assistant} src={assistantAvatar} alt="" className="ld-chat-avatar" /> : undefined}
                  time={time?.(m)}
                  live={busy && m.id === last?.id && m.role === 'assistant'}
                  ending={m.id === failedNow ? 'failed' : endings[m.id]}
                  headingLevel={headingLevel}
                  renderPart={renderPart}
                  renderAfter={renderAfter}
                  // Only the latest reply can still be answered: one the person has asked past reads as not answered.
                  answerable={m.id === last?.id}
                  onApproval={onApproval}
                  actions={busy ? undefined : m.role === 'user'
                    ? (onSend ? [{ label: l.edit, onSelect: () => edit(m) }] : undefined)
                    : [
                        { label: l.copy, done: l.copied, onSelect: () => navigator.clipboard?.writeText(messageText(m)) },
                        ...(onRetry && m.id === lastAssistant ? [{ label: l.retry, onSelect: () => retry(m.id) }] : []),
                      ]}
                  labels={l}
                />
              ))}
              {status === 'submitted' && last?.role === 'user' ? (
                <div className="ld-chat-msg" data-role="assistant" aria-hidden="true">
                  <Avatar name={assistant} src={assistantAvatar} alt="" className="ld-chat-avatar" />
                  <p className="ld-chat-thinking"><span>{l.thinking}</span><span className="ld-chat-dots"><span /><span /><span /></span></p>
                </div>
              ) : null}
              {keepSuggestions && !busy ? <div className="ld-chat-more">{offer}</div> : null}
            </div>
          ) : (
            <div className="ld-chat-empty">
              {empty}
              {offer}
            </div>
          )}
          <div ref={spacer} className="ld-chat-spacer" aria-hidden="true" />
        </div>
      </section>
      {away ? (
        <Button size="sm" variant="glass" className="ld-chat-latest" onClick={() => { toEnd(); focusComposer(); }}>{l.latest}</Button>
      ) : null}
      {/* Escape backs out one layer per press anywhere here: an edit, then a held message, then the reply. */}
      <div
        className="ld-chat-foot"
        onKeyDown={(e) => {
          // Escape during IME composition belongs to the IME, which cancels the composition with it.
          if (e.key !== 'Escape' || e.nativeEvent.isComposing || e.keyCode === 229 || e.defaultPrevented) return;
          if (editing) { e.preventDefault(); setEditing(undefined); setDraft(''); }
          else if (cancelHeld()) e.preventDefault();
          else if (busy && onStop) { e.preventDefault(); stop(); }
          // With nothing to back out of, Escape in the field is still the composer's: it never leaves the page, as a
          // screen's back on Escape would, with the conversation.
          else if (e.target === composer.current) e.preventDefault();
        }}
      >
        <p role="status" className="ld-sr-only">{said}</p>
        {failedNow ? (
          <div className="ld-chat-failure">
            <StatusText tone="critical">{reason ? l.failedBecause(reason) : l.failed}</StatusText>
            {onRetry ? <Button size="sm" onClick={() => retry()}>{l.tryAgain}</Button> : null}
          </div>
        ) : null}
        <p role="status" className={note ? 'ld-chat-note' : 'ld-chat-note ld-sr-only'}>{note}</p>
        {held?.ready && !busy ? (
          <Button size="sm" className="ld-chat-held" onClick={() => { send(held.text, held.files); focusComposer(); }}>{l.sendHeld(held.text)}</Button>
        ) : null}
        {onSend ? (
          <ChatComposer
            ref={composer}
            value={draft}
            onValueChange={setDraft}
            busy={busy}
            editing={!!editing}
            onCancelEdit={() => { setEditing(undefined); setDraft(''); focusComposer(); }}
            onSend={(text, files) => send(text, files, { edit: true })}
            onStop={onStop ? stop : undefined}
            escape={false}
            holdWhileBusy
            attachments={attachments}
            placeholder={`${l.message} ${assistant}…`}
            labels={l}
          />
        ) : null}
      </div>
    </div>
  );
}

// ---- One message ------------------------------------------------------------------------------------------------------

export interface ChatMessageAction {
  /** A verb, such as “Copy”. The button's name adds what it acts on. */
  label: string;
  /** Shown in place of `label` for a moment after a press, such as “Copied”. */
  done?: string;
  onSelect: () => unknown;
}

export interface ChatMessageProps {
  message: ChatMessageData;
  /** Who wrote it, as its heading. */
  author: string;
  /** Beside a reply: an Avatar with `alt=""`, since the heading names the author. */
  avatar?: React.ReactNode;
  time?: Date;
  /** Whether it's the reply still streaming. */
  live?: boolean;
  /** How it ended early, when it did. */
  ending?: 'stopped' | 'failed';
  /** Quiet buttons under it once it's done, such as Copy and Retry. */
  actions?: ChatMessageAction[];
  headingLevel?: 2 | 3 | 4 | 5;
  renderPart?: ChatProps['renderPart'];
  renderAfter?: ChatProps['renderAfter'];
  /** Whether its tool calls that wait can still be answered: false once the person has asked past it. Default `true`. */
  answerable?: boolean;
  onApproval?: ChatProps['onApproval'];
  labels?: Partial<ChatLabels>;
}

/** Up to six words of a message, to tell its buttons from another's: Copy “You have 3 unread…”. */
const gist = (m: ChatMessageData) => {
  const text = messageText(m).replace(/[#*_`>\[\]]/g, '').split(/\s+/).filter(Boolean);
  return text.length ? `“${text.slice(0, 6).join(' ')}${text.length > 6 ? '…' : ''}”` : '';
};
/** A source's site, for a link with no title; an address that doesn't parse shows as written. */
const host = (url: string) => { try { return new URL(url).hostname || url; } catch { return url; } };
const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

/**
 * One message as an `<article>` named by its heading, the author and time. The person's words sit in a bubble at the
 * end of the line; a reply's parts follow its avatar in order, with runs of tool calls drawn as one list of steps.
 */
export function ChatMessage({ message, author, avatar, time, live = false, ending, actions, headingLevel = 2, renderPart, renderAfter, answerable = true, onApproval, labels }: ChatMessageProps) {
  const l = withLabels(chatLabels, labels);
  const H = `h${headingLevel}` as 'h2';
  const id = React.useId();
  const mine = message.role === 'user';

  // Contiguous tool calls group into one list of steps.
  const groups: Array<{ key: string; tools?: ChatToolPart[]; part?: ChatPart }> = [];
  message.parts.forEach((part, i) => {
    if (isToolPart(part) && renderPart?.(part, message, { live }) === undefined) {
      const prev = groups.at(-1);
      if (prev?.tools) prev.tools.push(part);
      else groups.push({ key: `t${i}`, tools: [part] });
    } else groups.push({ key: `p${i}`, part });
  });
  const sources = message.parts.filter(isSourcePart);
  // A reply that waits for an Allow or a Deny isn't done, so it offers no Copy or Retry yet.
  const waiting = answerable && message.parts.some((p) => isToolPart(p) && p.state === 'approval-requested');

  return (
    <article className="ld-chat-msg" data-role={message.role} data-message-id={message.id} aria-labelledby={id} aria-busy={live || undefined}>
      {avatar}
      <div className="ld-chat-body">
        <div className={mine ? 'ld-chat-bubble' : 'ld-chat-parts'}>
        <H id={id} className="ld-chat-author">
          {author}
          {time ? <> · <time dateTime={time.toISOString()}>{clock.format(time)}</time></> : null}
        </H>
        {groups.map(({ key, tools, part }) => {
          if (tools) return <ChatSteps key={key} parts={tools} live={live} answerable={answerable} onApproval={onApproval} labels={l} />;
          const custom = renderPart?.(part!, message, { live });
          if (custom !== undefined) return <React.Fragment key={key}>{custom}</React.Fragment>;
          if (isTextPart(part!)) return mine
            ? <p key={key} className="ld-chat-text">{part.text}</p>
            : <ChatMarkdown key={key} headingLevel={Math.min(6, headingLevel + 1) as 3}>{part.text}</ChatMarkdown>;
          if (isReasoningPart(part!)) return <ChatReasoning key={key} text={part.text} live={live && part.state !== 'done'} labels={l} />;
          if (isFilePart(part!)) return <ChatFile key={key} part={part} />;
          return null;
        })}
        {sources.length ? (
          <div className="ld-chat-sources">
            <p className="ld-chat-sources-title">{l.sources}</p>
            <ul>{sources.map((s) => <li key={s.sourceId}><a href={s.url}>{s.title || host(s.url)}</a></li>)}</ul>
          </div>
        ) : null}
        </div>
        {renderAfter?.(message, { live })}
        {ending ? <p className="ld-chat-ending">{ending === 'stopped' ? l.stopped : l.failed}</p> : null}
        {actions?.length && !live && !waiting ? <MessageActions actions={actions} gist={gist(message)} /> : null}
      </div>
    </article>
  );
}

function MessageActions({ actions, gist }: { actions: ChatMessageAction[]; gist: string }) {
  const [done, setDone] = React.useState<string>();
  React.useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(undefined), 2000);
    return () => clearTimeout(t);
  }, [done]);
  return (
    <div className="ld-chat-actions">
      {actions.map((a) => (
        <Button
          key={a.label}
          size="sm"
          variant="plain"
          aria-label={`${done === a.label && a.done ? a.done : a.label} ${gist}`.trim()}
          onClick={() => { void a.onSelect(); if (a.done) setDone(a.label); }}
        >
          {done === a.label && a.done ? a.done : a.label}
        </Button>
      ))}
    </div>
  );
}

function ChatFile({ part }: { part: ChatFilePart }) {
  const name = part.filename ?? part.mediaType;
  if (part.mediaType.startsWith('image/')) return <img className="ld-chat-image" src={part.url} alt={part.filename ?? ''} />;
  return <a className="ld-chat-file" href={part.url} download={part.filename}>{name}</a>;
}

// ---- Reasoning --------------------------------------------------------------------------------------------------------

export interface ChatReasoningProps {
  text: string;
  /** Whether the model is still thinking. It opens while it does and closes when it ends, until the person toggles it. */
  live?: boolean;
  /** How long it thought, for “Thought for 4 seconds”. Measured from when it began, when not given. */
  seconds?: number;
  labels?: Partial<ChatLabels>;
}

/** A model's reasoning, one line that opens to the text: open while it streams and closed after. */
export function ChatReasoning({ text, live = false, seconds, labels }: ChatReasoningProps) {
  const l = withLabels(chatLabels, labels);
  const [chosen, setChosen] = React.useState<boolean>();
  const began = React.useRef(live ? Date.now() : undefined);
  const [took, setTook] = React.useState<number>();
  React.useEffect(() => {
    if (live && began.current === undefined) began.current = Date.now();
    if (!live && began.current !== undefined && took === undefined) setTook(Math.max(1, Math.round((Date.now() - began.current) / 1000)));
  }, [live, took]);
  const open = chosen ?? live;
  return (
    <Collapsible.Root className="ld-chat-reasoning" open={open} onOpenChange={setChosen}>
      <Collapsible.Trigger className="ld-chat-step-head">
        <Chevron />
        <span className={cn('ld-chat-step-verb', live && 'ld-chat-shimmer')}>{live ? l.reasoningLive : l.reasoningDone(seconds ?? took)}</span>
      </Collapsible.Trigger>
      <Collapsible.Panel className="ld-chat-step-panel">
        <p className="ld-chat-reasoning-text">{text}</p>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

const Chevron = () => (
  <svg className="ld-chat-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true">
    <path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ---- Tool steps -------------------------------------------------------------------------------------------------------

export interface ChatStepsProps {
  /** Tool calls in the order they ran. */
  parts: ChatToolPart[];
  /** Whether the reply is still streaming, so a call without output is running. */
  live?: boolean;
  /** Whether a call that waits can still be answered: false once the person has asked past its reply. Default `true`. */
  answerable?: boolean;
  onApproval?: ChatProps['onApproval'];
  labels?: Partial<ChatLabels>;
}

/**
 * A tool call's state in words, with the tone its StatusText takes. A call that waits on a reply the person has asked
 * past (`answerable` false) reads as not answered.
 */
function stateOf(part: ChatToolPart, live: boolean, answerable: boolean, l: ChatLabels): { word: string; tone: StatusTone } {
  switch (part.state) {
    case 'input-streaming': return { word: l.tool.preparing, tone: 'neutral' };
    case 'input-available': return { word: live ? l.tool.running : l.tool.waiting, tone: 'neutral' };
    case 'approval-requested': return answerable ? { word: l.tool.needsYou, tone: 'caution' } : { word: l.tool.unanswered, tone: 'neutral' };
    case 'approval-responded': return part.approval?.approved ? { word: l.tool.allowed, tone: 'neutral' } : { word: l.tool.denied, tone: 'neutral' };
    case 'output-available': return { word: l.tool.done, tone: 'positive' };
    case 'output-error': return { word: l.tool.failed, tone: 'critical' };
    case 'output-denied': return { word: l.tool.denied, tone: 'neutral' };
  }
}

/**
 * A run of tool calls as a list of steps. Each is one line, its verb, what it acted on and its state in words, which
 * opens to its input and output. A call that waits for the person asks right in the list, with Allow and Deny.
 */
export function ChatSteps({ parts, live = false, answerable = true, onApproval, labels }: ChatStepsProps) {
  const l = withLabels(chatLabels, labels);
  return (
    <ol className="ld-chat-steps">
      {parts.map((part) => <ChatStep key={part.toolCallId} part={part} live={live} answerable={answerable} onApproval={onApproval} labels={l} />)}
    </ol>
  );
}

function ChatStep({ part, live, answerable, onApproval, labels: l }: { part: ChatToolPart; live: boolean; answerable: boolean; onApproval?: ChatProps['onApproval']; labels: ChatLabels }) {
  const { verb, subject } = describeTool(part);
  const call = subject ? `${verb} ${subject}` : verb;
  /** The call as a question names it, its subject set apart: “Archive messages: 14 newsletters”. */
  const asked = subject ? `${verb}: ${subject}` : verb;
  const { word, tone } = stateOf(part, live, answerable, l);
  const trigger = React.useRef<HTMLButtonElement>(null);
  // Answering takes the buttons away, so focus moves to the step, which then reads its new state.
  const answered = React.useRef(false);
  React.useEffect(() => {
    if (answered.current && part.state !== 'approval-requested') { answered.current = false; trigger.current?.focus(); }
  }, [part.state]);
  const asking = part.state === 'approval-requested' && part.approval && answerable && onApproval;
  const hasBody = part.input !== undefined || part.output !== undefined || !!part.errorText;
  const answer = (approved: boolean) => {
    answered.current = true;
    void onApproval?.({ id: part.approval!.id, approved });
  };
  return (
    <li className="ld-chat-step" data-state={part.state}>
      <Collapsible.Root>
        <Collapsible.Trigger ref={trigger} className="ld-chat-step-head" disabled={!hasBody} aria-disabled={!hasBody || undefined}>
          {hasBody ? <Chevron /> : <span className="ld-chat-chevron" aria-hidden="true" />}
          <span className={cn('ld-chat-step-verb', (part.state === 'input-streaming' || (part.state === 'input-available' && live)) && 'ld-chat-shimmer')}>{verb}</span>
          {subject ? <span className="ld-chat-step-subject">{subject}</span> : null}
          <StatusText tone={tone} className="ld-chat-step-state">{word}</StatusText>
        </Collapsible.Trigger>
        <Collapsible.Panel className="ld-chat-step-panel">
          {part.input !== undefined ? <CodeBlock title={`${call}: input`} overflow="wrap">{asText(part.input)}</CodeBlock> : null}
          {part.output !== undefined ? <CodeBlock title={`${call}: output`} overflow="wrap">{asText(part.output)}</CodeBlock> : null}
          {part.errorText ? <p className="ld-chat-step-error">{part.errorText}</p> : null}
        </Collapsible.Panel>
      </Collapsible.Root>
      {asking ? (
        <div className="ld-chat-ask" role="group" aria-label={l.allowQuestion(asked)}>
          <p>{l.allowQuestion(asked)}</p>
          <div className="ld-chat-ask-actions">
            <Button size="sm" variant="filled" aria-label={`${l.allow} ${asked}`} onClick={() => answer(true)}>{l.allow}</Button>
            <Button size="sm" aria-label={`${l.deny} ${asked}`} onClick={() => answer(false)}>{l.deny}</Button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

// ---- Composer ---------------------------------------------------------------------------------------------------------

export interface ChatComposerProps {
  value: string;
  onValueChange: (value: string) => void;
  /** Sends the words and files. Return `false` to keep them in the composer. */
  onSend: (text: string, files?: FileList) => boolean | void;
  /**
   * Whether a reply is streaming: Send becomes Stop, and Escape stops it. With `holdWhileBusy`, text in the field
   * still sends, through Enter or a Send beside Stop, for `onSend` to hold until the reply ends.
   */
  busy?: boolean;
  onStop?: () => void;
  /** Whether the person is editing an earlier message, which shows a note and Cancel above the field. */
  editing?: boolean;
  onCancelEdit?: () => void;
  /** Whether it takes files, and which: `true`, or an `accept` list. Default `false`. */
  attachments?: boolean | string;
  placeholder?: string;
  /**
   * Whether text sent while a reply streams goes to `onSend`, for it to hold until the reply ends, with a Send beside
   * Stop. Chat passes `true`. Default `false`: while busy, Enter and Send do nothing.
   */
  holdWhileBusy?: boolean;
  /** Whether Escape cancels an edit or stops the reply. Chat passes `false` and handles Escape around the composer. Default `true`. */
  escape?: boolean;
  labels?: Partial<ChatLabels>;
  ref?: React.Ref<HTMLTextAreaElement>;
}

/**
 * A `<form>` with a `<textarea>` that grows with its text, and one button that sends or, while a reply streams,
 * stops it. Enter sends and Shift+Enter starts a new line, except while an input method composes. Files can be attached
 * with a button or dropped on it.
 */
export function ChatComposer({ value, onValueChange, onSend, busy = false, onStop, editing, onCancelEdit, attachments = false, placeholder, escape = true, holdWhileBusy = false, labels, ref }: ChatComposerProps) {
  const l = withLabels(chatLabels, labels);
  const id = React.useId();
  const picker = React.useRef<HTMLInputElement>(null);
  const field = React.useRef<HTMLTextAreaElement>(null);
  const setField = (el: HTMLTextAreaElement | null) => {
    field.current = el;
    if (typeof ref === 'function') ref(el);
    else if (ref) ref.current = el;
  };
  const [files, setFiles] = React.useState<File[]>([]);
  const fileList = () => {
    if (!files.length) return undefined;
    const t = new DataTransfer();
    files.forEach((f) => t.items.add(f));
    return t.files;
  };
  const submit = () => {
    if ((busy && !holdWhileBusy) || (!value.trim() && !files.length)) return;
    if (onSend(value, fileList()) === false) return;
    onValueChange('');
    setFiles([]);
    // While a reply streams, the Send beside Stop leaves with the text it sent: focus goes back to the field.
    if (document.activeElement !== field.current) field.current?.focus();
  };
  const add = (list: FileList | null) => { if (list?.length) setFiles((prev) => [...prev, ...Array.from(list)]); };
  return (
    <form
      className="ld-chat-composer"
      onSubmit={(e) => { e.preventDefault(); submit(); }}
      onDragOver={attachments ? (e) => e.preventDefault() : undefined}
      onDrop={attachments ? (e) => { e.preventDefault(); add(e.dataTransfer.files); } : undefined}
      onKeyDown={(e) => {
        if (!escape || e.key !== 'Escape' || e.nativeEvent.isComposing || e.keyCode === 229) return;
        if (editing) { e.preventDefault(); onCancelEdit?.(); } else if (busy && onStop) { e.preventDefault(); onStop(); }
      }}
    >
      {editing ? (
        <div className="ld-chat-editing">
          <p>{l.editing}</p>
          <Button size="sm" variant="plain" onClick={onCancelEdit}>{l.cancel}</Button>
        </div>
      ) : null}
      <div className="ld-chat-box">
        {files.length ? (
          <ul className="ld-chat-files">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="ld-chat-chip">
                <span>{f.name}</span>
                <button type="button" className="ld-chat-chip-remove" aria-label={l.remove(f.name)} onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}>
                  <svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 3 6 6M9 3 3 9" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" /></svg>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <label htmlFor={`${id}-field`} className="ld-sr-only">{l.message}</label>
        <textarea
          ref={setField}
          id={`${id}-field`}
          className="ld-chat-field"
          rows={1}
          value={value}
          placeholder={placeholder}
          aria-describedby={`${id}-keys`}
          onChange={(e) => onValueChange(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) { e.preventDefault(); submit(); }
          }}
        />
        <span id={`${id}-keys`} className="ld-sr-only">{l.keys}</span>
        <div className="ld-chat-tools">
          {attachments ? (
            <>
              <Button variant="plain" icon={<PaperClip />} aria-label={l.attach} onClick={() => picker.current?.click()} />
              <input ref={picker} type="file" multiple hidden accept={typeof attachments === 'string' ? attachments : undefined} onChange={(e) => { add(e.currentTarget.files); e.currentTarget.value = ''; }} />
            </>
          ) : null}
          {busy && holdWhileBusy && (value.trim() || files.length) ? <Button type="submit" variant="tinted" icon={<ArrowUp />} aria-label={l.send} /> : null}
          <Button
            type={busy ? 'button' : 'submit'}
            variant="filled"
            className="ld-chat-send"
            icon={busy ? <StopIcon /> : <ArrowUp />}
            aria-label={busy ? l.stop : l.send}
            onClick={busy ? onStop : undefined}
          />
        </div>
      </div>
    </form>
  );
}

const ArrowUp = () => <svg viewBox="0 0 16 16" fill="none"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg>;
const StopIcon = () => <svg viewBox="0 0 16 16"><rect x="4" y="4" width="8" height="8" rx="1.5" fill="currentColor" /></svg>;
const PaperClip = () => <svg viewBox="0 0 16 16" fill="none"><path d="m13.5 7.5-5.3 5.3a3.2 3.2 0 0 1-4.5-4.5l5.6-5.6a2.1 2.1 0 0 1 3 3L6.7 11.3a1.1 1.1 0 0 1-1.5-1.5l5-5" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" /></svg>;
