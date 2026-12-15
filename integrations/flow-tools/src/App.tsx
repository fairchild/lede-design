import * as React from 'react';
import { ThemeProvider } from '@/components/lede/theme-provider';
import { AlertDialog } from '@/components/lede/alert-dialog';
import { AgentGlyph } from '@/components/lede/blocks/agent-changes';
import { InboxFlow, type InboxMessage, type InboxNotice } from '@/components/lede/flows/inbox';
import { AppearanceFlow, type AppearancePrefs } from '@/components/lede/flows/settings';
import { createToolbox, type Allow, type PendingCall } from './tools/core';
import { inboxTools } from './tools/inbox';
import { appearanceTools } from './tools/appearance';
import { registerWebMCP } from './tools/webmcp';
import { initialAppearance, initialMessages } from './data';

/** Who made a change: the person, from the screen, or the assistant, through a tool. */
type Actor = 'person' | 'assistant';
type How = 'archived' | 'deleted';
interface Removal { how: How; by: Actor; messages: InboxMessage[] }
interface State { messages: InboxMessage[]; removed: Removal[]; appearance: AppearancePrefs; notice?: InboxNotice & { id: number } }

/** The app's state outside React, so a tool reads what a call before it changed, in the same turn. */
function createStore(initial: State) {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set: (next: (s: State) => State) => { state = next(state); listeners.forEach((l) => l()); },
    subscribe: (l: () => void) => { listeners.add(l); return () => listeners.delete(l); },
  };
}
type Store = ReturnType<typeof createStore>;

const count = (n: number) => `${n} ${n === 1 ? 'message' : 'messages'}`;
const DONE: Record<How, string> = { archived: 'Archived', deleted: 'Deleted' };
/** The benchmark's build (`vite build --mode bench`) skips the question and reports each change; no other build can. */
const BENCH = import.meta.env.MODE === 'bench';

/** The notice says who did it, so a change the person didn't make by hand is never silent. */
function remove(store: Store, how: How, by: Actor, ids: string[]) {
  store.set((s) => {
    const gone = s.messages.filter((m) => ids.includes(m.id));
    if (!gone.length) return s;
    const text = by === 'assistant' ? `The assistant ${how} ${count(gone.length)}.` : `${DONE[how]} ${count(gone.length)}.`;
    return {
      ...s,
      messages: s.messages.filter((m) => !ids.includes(m.id)),
      removed: [...s.removed, { how, by, messages: gone }],
      // The assistant's actions carry its spark, so the notice shows who acted at a glance as well as in words.
      notice: { id: (s.notice?.id ?? 0) + 1, text, icon: by === 'assistant' ? <AgentGlyph /> : undefined, action: { label: 'Undo', onSelect: () => undo(store) } },
    };
  });
}

function undo(store: Store) {
  store.set((s) => {
    const last = s.removed.at(-1);
    if (!last) return s;
    const back = [...s.messages, ...last.messages].sort((a, b) => b.datetime.localeCompare(a.datetime));
    return { ...s, messages: back, removed: s.removed.slice(0, -1), notice: { id: (s.notice?.id ?? 0) + 1, text: `Restored ${count(last.messages.length)}.` } };
  });
}

function useRoute() {
  const read = () => location.hash.replace(/^#\/?/, '');
  const [route, setRoute] = React.useState(read);
  React.useEffect(() => {
    const on = () => setRoute(read());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function App() {
  const [store] = React.useState(() => createStore({ messages: initialMessages, removed: [], appearance: initialAppearance }));
  const state = React.useSyncExternalStore(store.subscribe, store.get);
  const route = useRoute();
  const selectedId = route.startsWith('m/') ? route.slice(2) : undefined;

  // A consequential call waits on the person: the dialog names what the assistant asked for.
  type Queued = PendingCall & { answer: (yes: boolean) => void };
  const [pending, setPending] = React.useState<Queued | null>(null);
  const queue = React.useRef<Queued[]>([]);
  // Leaving declines whatever is still waiting, so no call hangs.
  React.useEffect(() => () => { for (const q of [...queue.current]) q.answer(false); }, []);
  const allow = React.useCallback<Allow>(
    (call) => {
      if (BENCH || !call.tool.hints.consequential) return true;
      // One question at a time: a call that comes while one is open waits its turn.
      return new Promise<boolean>((resolve) => {
        let settled = false;
        const ask: Queued = { ...call, answer: (yes) => {
          if (settled) return;
          settled = true;
          resolve(yes);
          queue.current = queue.current.filter((q) => q !== ask);
          setPending(queue.current[0] ?? null);
        } };
        queue.current.push(ask);
        setPending((open) => open ?? ask);
      });
    },
    [],
  );

  // The tools call the same functions the flows' own controls do, through the store, as the assistant.
  const box = React.useMemo(
    () =>
      createToolbox(
        [
          ...inboxTools({
            messages: () => store.get().messages,
            archive: (ids) => remove(store, 'archived', 'assistant', ids),
            delete: (ids) => remove(store, 'deleted', 'assistant', ids),
          }),
          ...appearanceTools({
            value: () => store.get().appearance,
            onValueChange: (appearance) => store.set((s) => ({ ...s, appearance })),
          }),
        ],
        { allow },
      ),
    [store, allow],
  );
  React.useEffect(() => {
    const registration = new AbortController();
    registerWebMCP(box, { signal: registration.signal });
    return () => registration.abort();
  }, [box]);

  // For the benchmark: each change goes to the harness's server, which checks the result after the agent stops. `seq`
  // orders the reports, which can arrive out of order.
  const seq = React.useRef(0);
  React.useEffect(() => {
    if (!BENCH) return;
    void fetch('/__state', {
      method: 'POST',
      keepalive: true,
      body: JSON.stringify({ seq: ++seq.current, messages: state.messages.map((m) => m.id), removed: state.removed.map((r) => ({ how: r.how, by: r.by, ids: r.messages.map((m) => m.id) })), appearance: state.appearance }),
    }).catch(() => undefined);
  }, [state]);

  const a = state.appearance;
  return (
    <ThemeProvider
      scheme={a.scheme}
      contrast={a.highContrast ? 'high' : 'standard'}
      accent={a.accent}
      shape={a.shape}
      density={a.compact ? 'compact' : 'regular'}
      glass={a.solidGlass ? 'solid' : 'regular'}
      surface="base"
      className="ft-app"
    >
      <nav className="ft-nav" aria-label="Sections">
        <a href="#/" aria-current={route === 'appearance' ? undefined : 'page'}>Inbox</a>
        <a href="#/appearance" aria-current={route === 'appearance' ? 'page' : undefined}>Appearance</a>
      </nav>
      <main className="ft-main">
        {route === 'appearance' ? (
          <AppearanceFlow value={a} onValueChange={(appearance) => store.set((s) => ({ ...s, appearance }))} back={{ href: '#/', label: 'Inbox' }} />
        ) : (
          <InboxFlow
            messages={state.messages}
            selectedId={selectedId}
            hrefFor={(id) => `#/m/${id}`}
            listHref="#/"
            onArchive={(ids) => remove(store, 'archived', 'person', ids)}
            onDelete={(ids) => remove(store, 'deleted', 'person', ids)}
            notice={state.notice}
            notFound={selectedId ? { title: 'This message isn’t in the Inbox' } : undefined}
            locale="en-US"
          />
        )}
      </main>
      <AlertDialog
        open={!!pending}
        onOpenChange={(open) => { if (!open) pending?.answer(false); }}
        title={pending ? `${pending.summary}?` : ''}
        description="The assistant asked to do this. It goes ahead only if you allow it."
        confirmLabel={pending?.summary.split(' ')[0] ?? 'Allow'}
        cancelLabel="Don’t allow"
        tone="critical"
        onConfirm={() => pending?.answer(true)}
      />
    </ThemeProvider>
  );
}
