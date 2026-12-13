import * as React from 'react';
import { useChat } from '@ai-sdk/react';
import { ThemeProvider } from '@/components/lede/theme-provider';
import { SegmentedControl } from '@/components/lede/segmented-control';
import { PageHeader } from '@/components/lede/blocks/page-header';
import { Chat as Conversation, messageText, type ChatMessageData, type ChatPart } from '@/components/lede/blocks/chat';
import { SPEC_DATA_PART_TYPE, type Spec } from '@json-render/core';
import { catalog, type CatalogAction } from '@/components/lede/json-render/catalog';
import { specFromParts } from '@/components/lede/json-render/patches';
import { SpecView, type HeldAction, type SpecHandlers } from '@/components/lede/json-render/spec-view';
import { transport, chatApi } from './transport';
import type { AppMessage } from './app-message';
import { describe } from './describe';
import { ASSISTANT, SUGGESTIONS } from './assistant';
import './chat.css';

const SCHEMES = ['System', 'Light', 'Dark'] as const;
export type Scheme = (typeof SCHEMES)[number];
type State = Record<string, unknown>;
/** Each screen's state as the person left it, by the id of the reply that drew it. */
export type Screens = Record<string, State>;

/** The Appearance control, and the ThemeProvider scheme each choice sets. */
export const Appearance = ({ value, onValueChange }: { value: Scheme; onValueChange: (value: Scheme) => void }) => (
  <SegmentedControl label="Appearance" size="sm" options={[...SCHEMES]} value={value} onValueChange={(v) => onValueChange(v as Scheme)} />
);
export const schemeOf = (scheme: Scheme) => (scheme === 'System' ? 'auto' : scheme === 'Dark' ? 'dark' : 'light');

/** The name of the focused control in a screen, such as a row's title: the control a person just used. */
const focusedName = () => {
  const el = document.activeElement?.closest('.jrc-screen') ? document.activeElement : null;
  return el?.getAttribute('aria-label') ?? el?.querySelector('.ld-row-title')?.textContent ?? el?.textContent?.trim() ?? undefined;
};
const ACTIONS = Object.keys(catalog.data.actions) as CatalogAction[];

/** Why a finished reply shows nothing: no words and no screen, or a screen that can't draw, such as patches to an old one. */
const emptiness = (message: ChatMessageData) => {
  const spec = specFromParts((message as AppMessage).parts);
  if (spec?.elements[spec.root]) return undefined;
  if (message.parts.some((p) => p.type === SPEC_DATA_PART_TYPE)) return 'The reply’s screen couldn’t be drawn.';
  return messageText(message) ? undefined : 'The reply was empty.';
};

/** The chat as a page of its own, with its theme and the Appearance control. */
export function Chat() {
  const [scheme, setScheme] = React.useState<Scheme>('System');
  return (
    <ThemeProvider scheme={schemeOf(scheme)} surface="grouped" className="jrc-app">
      <main className="jrc-page jrc-chat-page">
        <ChatPage actions={<Appearance value={scheme} onValueChange={setScheme} />} autoFocus />
      </main>
    </ThemeProvider>
  );
}

/** One fired action, with the params its handler received. */
export interface RanAction { name: CatalogAction; params: Record<string, unknown> }

/** What a reply's account of itself can show: the request that asked for it, and what its screen did since. */
export interface TraceProps {
  message: AppMessage;
  /** The spec its parts build so far. */
  spec: Spec | null;
  /** The person's words and each earlier screen's state, as the request that drew this reply sent them. */
  asked?: { text: string; screens: Screens };
  /** The screen's state now. */
  state?: State;
  ran: RanAction[];
  held: HeldAction[];
  live: boolean;
}

export interface ChatPageProps {
  /** Beside the title, such as the Appearance control. */
  actions?: React.ReactNode;
  /** Drawn under each reply, such as an account of how it was made. */
  trace?: (props: TraceProps) => React.ReactNode;
  /** A question to send once, such as from a link; `key` changes for each new one. It waits for a streaming reply. */
  ask?: { text: string; key: number };
  /** PageHeader's `focusOnMount`. Pass false when the page around the chat moves focus itself. */
  focusOnMount?: boolean;
  /** Whether focus starts in the composer, for a page that is only the chat. */
  autoFocus?: boolean;
}

/** What a reply's screen did, kept for `trace`. */
interface Did { ran: RanAction[]; held: HeldAction[]; state?: State }

/**
 * The chat page: a title, then Lede's Chat block, which draws the conversation and the composer. Chat draws the text,
 * the ending of each reply and its failures; this page adds what json-render brings: each reply's screen in place of
 * its spec parts, a note of each action under it, and the screens' state sent with each request.
 */
export function ChatPage({ actions, trace, ask, focusOnMount, autoFocus }: ChatPageProps) {
  const { messages, sendMessage, status, stop, error, regenerate } = useChat<AppMessage>({ transport });
  const [notes, setNotes] = React.useState<Record<string, string[]>>({});
  const [times, setTimes] = React.useState<Record<string, Date>>({});
  // What each screen did, for `trace`, in a store each reply's account reads for itself: a key typed in one screen
  // draws that account again, not the whole conversation.
  const did = React.useMemo(() => new DidStore(), []);
  const tracing = !!trace;
  // Each screen's state as the person left it, sent with the next message so the model sees what they entered.
  const screens = React.useRef<Screens>({});
  // A reply that failed is left out of what the model reads, so it isn't taken as an answer. The one failing now
  // counts before its mark is recorded, since a held question can go in the same render that the failure shows.
  // A reply the person stopped is theirs, not a failure, however little it holds. Stop can come before the reply
  // begins, so the question it answers counts too.
  const failed = React.useRef(new Set<string>());
  const stopped = React.useRef(new Set<string>());
  const last = messages.at(-1);
  const wasStopped = (m: AppMessage) => stopped.current.has(m.id) || stopped.current.has(messages[messages.indexOf(m) - 1]?.id ?? '');
  const failingNow = status === 'error' || (status === 'ready' && last?.role === 'assistant' && !wasStopped(last) && emptiness(last)) ? last?.id : undefined;
  React.useEffect(() => { if (failingNow) failed.current.add(failingNow); }, [failingNow]);
  const body = () => ({
    screens: screens.current,
    failed: messages.filter((m) => m.role === 'assistant' && (failed.current.has(m.id) || m.id === failingNow)).map((m) => m.id),
  });
  // What each question's request carried, by the question's place among the person's turns, for `trace`.
  const asked = React.useRef<Array<{ text: string; screens: Screens }>>([]);
  const record = (at: number, text: string) => { if (tracing) asked.current[at] = { text, screens: structuredClone(screens.current) }; };
  const questions = messages.filter((m) => m.role === 'user').length;

  React.useEffect(() => {
    const fresh = messages.filter((m) => !times[m.id]);
    if (fresh.length) setTimes((prev) => ({ ...prev, ...Object.fromEntries(fresh.map((m) => [m.id, new Date()])) }));
  }, [messages, times]);

  const keep = React.useCallback((id: string, state: State) => {
    screens.current[id] = state;
    if (tracing) did.change(id, (d) => ({ ...d, state }));
  }, [tracing, did]);
  const note = React.useCallback((id: string, text: string, ran?: RanAction) => {
    setNotes((prev) => ({ ...prev, [id]: [...(prev[id] ?? []), text] }));
    if (ran && tracing) did.change(id, (d) => ({ ...d, ran: [...d.ran, ran] }));
  }, [tracing, did]);
  const hold = React.useCallback((id: string, held: HeldAction) => did.change(id, (d) => ({ ...d, held: [...d.held, held] })), [did]);

  // A reply's spec parts draw as one screen, where its first spec part sits; the rest of them draw nothing.
  const renderPart = (part: ChatPart, message: ChatMessageData, { live }: { live: boolean }) => {
    if (part.type !== SPEC_DATA_PART_TYPE) return undefined;
    if (message.parts.find((p) => p.type === SPEC_DATA_PART_TYPE) !== part) return null;
    return <Screen message={message as AppMessage} live={live} onNote={note} onStateChange={keep} onHeld={tracing ? hold : undefined} />;
  };

  const renderAfter = (message: ChatMessageData, { live }: { live: boolean }) => {
    const list = notes[message.id];
    const at = messages.indexOf(message as AppMessage);
    return (
      <>
        {list?.length ? <ul className="jrc-notes" aria-label="What you did here">{list.map((n, i) => <li key={i}>{n}</li>)}</ul> : null}
        {trace && message.role === 'assistant' ? (
          <Account
            trace={trace}
            store={did}
            message={message as AppMessage}
            asked={asked.current[messages.slice(0, at).filter((q) => q.role === 'user').length - 1]}
            live={live}
          />
        ) : null}
      </>
    );
  };

  return (
    <>
      <PageHeader
        title={`Ask ${ASSISTANT}`}
        summary={chatApi ? `Replies come from ${chatApi}, and can bring a screen with them.` : 'Replies come from a script here, and can bring a screen with them.'}
        actions={actions}
        focusOnMount={focusOnMount}
      />
      <Conversation
        className="jrc-chat"
        messages={messages}
        status={status}
        error={error}
        assistant={ASSISTANT}
        time={(m) => times[m.id]}
        empty={<p className="jrc-muted">Ask about your week, inbox, notifications, sign-up or projects. Each reply can bring a screen you can use.</p>}
        suggestions={SUGGESTIONS}
        keepSuggestions
        ask={ask}
        autoFocus={autoFocus}
        failure={emptiness}
        renderPart={renderPart}
        renderAfter={renderAfter}
        onSend={({ text, messageId }) => {
          // An edit replaces its question in place, and the replies after it.
          const at = messageId ? messages.filter((m) => m.role === 'user').findIndex((m) => m.id === messageId) : questions;
          record(at, text);
          return sendMessage({ text, ...(messageId ? { messageId } : {}) }, { body: body() });
        }}
        onStop={() => {
          if (last) stopped.current.add(last.id);
          return stop();
        }}
        onRetry={({ messageId }) => {
          const question = messages.findLast((m) => m.role === 'user');
          if (question) record(questions - 1, messageText(question));
          return regenerate({ ...(messageId ? { messageId } : {}), body: body() });
        }}
        labels={{ keys: 'Enter sends, once any reply ends, and Shift+Enter starts a new line. Escape cancels a waiting question, then stops a reply.' }}
      />
    </>
  );
}

interface ScreenProps {
  message: AppMessage;
  live: boolean;
  onNote: (id: string, text: string, ran?: RanAction) => void;
  onStateChange: (id: string, state: State) => void;
  onHeld?: (id: string, held: HeldAction) => void;
}

/** The screen a reply's spec describes, with an action's note going under the reply. Drawn again only when its reply changes. */
const Screen = React.memo(function Screen({ message, live, onNote, onStateChange, onHeld }: ScreenProps) {
  const spec = React.useMemo(() => specFromParts(message.parts), [message.parts]);
  const specRef = React.useRef(spec);
  specRef.current = spec;
  // The handlers read the latest spec through a ref, so they stay the same functions while the reply streams.
  const handlers = React.useMemo<SpecHandlers>(
    () => Object.fromEntries(ACTIONS.map((name) => [name, (params: Record<string, unknown>) => {
      onNote(message.id, describe(specRef.current, name, params, focusedName()), { name, params });
    }])),
    [message.id, onNote],
  );
  const keep = React.useCallback((next: State) => onStateChange(message.id, next), [message.id, onStateChange]);
  const hold = React.useMemo(() => (onHeld ? (h: HeldAction) => onHeld(message.id, h) : undefined), [message.id, onHeld]);
  if (!spec?.elements[spec.root]) return null;
  return (
    <div className="jrc-screen">
      <SpecView spec={spec} streaming={live} headingLevel={3} handlers={handlers} onStateChange={keep} onActionHeld={hold} />
    </div>
  );
});

const NONE: Did = { ran: [], held: [] };

/** What each reply's screen did, by its id, for the accounts that read it. */
class DidStore {
  private by = new Map<string, Did>();
  private listeners = new Set<() => void>();
  get = (id: string) => this.by.get(id) ?? NONE;
  change(id: string, f: (d: Did) => Did) {
    this.by.set(id, f(this.get(id)));
    this.listeners.forEach((l) => l());
  }
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
}

interface AccountProps { trace: NonNullable<ChatPageProps['trace']>; store: DidStore; message: AppMessage; asked: TraceProps['asked']; live: boolean }

/** A reply's account, drawn again when its own screen changes. */
const Account = React.memo(function Account({ trace, store, message, asked, live }: AccountProps) {
  const d = React.useSyncExternalStore(store.subscribe, () => store.get(message.id));
  const spec = React.useMemo(() => specFromParts(message.parts), [message.parts]);
  return <>{trace({ message, spec, asked, ran: d.ran, held: d.held, state: d.state, live })}</>;
});
