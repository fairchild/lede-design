'use client';

import * as React from 'react';
import { flushSync } from 'react-dom';
import { Collapsible } from '@base-ui/react/collapsible';
import { Button } from '../button';
import { AlertDialog } from '../alert-dialog';
import { StatusText, type StatusTone } from '../status-text';
import { cn, withLabels } from '../cn';
import type { ToneSubset } from '../tone';

/**
 * Where a set of changes from an agent stands. `'proposed'` and `'needs-you'` haven't happened yet, `'applied'` has,
 * and `'undone'` and `'discarded'` ended with nothing changed.
 */
export type AgentChangesState = 'proposed' | 'needs-you' | 'applied' | 'undone' | 'discarded';

/** One thing the agent changed, or would change. */
export interface AgentChange {
  /** Unique in the list; keys the row. */
  id: string;
  /** What it acts on, such as a message's subject or a setting's name. */
  title: React.ReactNode;
  /** One line under the title, such as who sent the message. */
  detail?: React.ReactNode;
  /** The value before the change, shown struck through. Pass it with `after`. */
  before?: React.ReactNode;
  /** The value after the change. */
  after?: React.ReactNode;
}

export interface AgentChangesAction {
  /** A verb for what it does, such as “Undo” or “Apply 3 changes”. */
  label: string;
  /**
   * Runs on press, or on the person's yes when `confirm` is set. It may change `state` now or after a round trip. Return
   * a Promise for a round trip: until it settles the block is `aria-busy` and its actions are `aria-disabled` and do
   * nothing, so a second press can't run twice. A rejected Promise frees them again and leaves `state` to you.
   */
  onSelect: () => void | Promise<unknown>;
  /** `'primary'` is the one filled button, `'critical'` destroys something. Default `'neutral'`. */
  tone?: ToneSubset<'neutral' | 'primary' | 'critical'>;
  /**
   * Ask a person first, in an AlertDialog, and run `onSelect` only on their yes. For a step an agent may propose but
   * only a person may take, such as one that can't be undone.
   */
  confirm?: { title: React.ReactNode; description?: React.ReactNode; confirmLabel: string };
}

/** AgentChanges' own words. Override any of them through `labels`; the rest stay English. */
export interface AgentChangesLabels {
  /** The state in words, shown before the summary, so the dashed or solid edge never carries it alone. */
  state: Record<AgentChangesState, string>;
  /** The button that opens the list of changes. */
  show: string;
  /** The same button once the list is open. */
  hide: string;
  /** The button that backs out of an action's `confirm` dialog. */
  cancel: string;
  /** Read before a struck-through `before` value. */
  was: string;
  /** Read before an `after` value. */
  now: string;
}

export const agentChangesLabels: AgentChangesLabels = {
  state: { proposed: 'Proposed', 'needs-you': 'Needs you', applied: 'Done', undone: 'Undone', discarded: 'Discarded' },
  show: 'Show changes',
  hide: 'Hide changes',
  cancel: 'Cancel',
  was: 'was',
  now: 'now',
};

const TONE: Record<AgentChangesState, StatusTone> = {
  proposed: 'neutral', 'needs-you': 'caution', applied: 'positive', undone: 'neutral', discarded: 'neutral',
};

export interface AgentChangesProps {
  /**
   * The takeaway, count and verb first, then who: “14 archived by the assistant”, “3 changes from the assistant”. It
   * names the block.
   */
  title: React.ReactNode;
  /** Where the changes stand. It sets the edge, the state word and the spark's color. */
  state: AgentChangesState;
  /**
   * The agent's own mark in place of the spark, for a product with more than one agent: an `<svg>` icon, or an `<img>` of its
   * avatar, which fills the badge. It's hidden from assistive tech, since the title names who acted.
   */
  icon?: React.ReactNode;
  /** One line after the state word, such as what the agent was asked or why it stopped. */
  summary?: React.ReactNode;
  /** What changed, or would. The list stays closed until the person opens it, and find-in-page can open it. */
  changes: AgentChange[];
  /**
   * Keep it to three, most likely first. In `'applied'`, Undo for as long as the change can be undone. `onSelect` may
   * change `state` later, as after a round trip: focus moves to the title once the button goes.
   */
  actions?: AgentChangesAction[];
  /** Whether the list is open at first. Default `false`. */
  defaultOpen?: boolean;
  /** Level of the title's heading. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Words to use in place of the English defaults in `agentChangesLabels`. */
  labels?: Partial<AgentChangesLabels>;
  /** Classes for the `<section>`. */
  className?: string;
}

/** The agent's mark: a four-point spark, the same in every state, beside words that say who acted. */
export function AgentGlyph({ className }: { className?: string }) {
  return (
    <svg className={cn('ld-agent-glyph', className)} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 1q.9 6.1 7 7-6.1.9-7 7-.9-6.1-7-7 6.1-.9 7-7Z" fill="currentColor" />
    </svg>
  );
}

/**
 * A summary of what an agent did or proposes, one line that opens to the list: a `<section>` named by its title, with
 * the state in words, a Show changes button and up to three actions. Changes not yet made draw a dashed edge, and
 * made ones a solid one. When an action takes away the button that had focus, focus moves to the title, which then
 * reads the new state; a screen that removes the whole block moves focus itself.
 */
export function AgentChanges(props: AgentChangesProps) {
  const l = withLabels(agentChangesLabels, props.labels);
  const state = { ...agentChangesLabels.state, ...props.labels?.state };
  const H = `h${props.headingLevel ?? 3}` as 'h3';
  const titleId = React.useId();
  const summaryId = React.useId();
  const titleRef = React.useRef<HTMLHeadingElement>(null);
  const [open, setOpen] = React.useState(props.defaultOpen ?? false);
  // An action usually changes `state`, and its button goes with the old one, now or once a slow action settles. Focus
  // moves to the title in the commit that takes the button away, so no frame shows it on <body>, unless the person or
  // the action already moved it.
  const pressed = React.useRef<HTMLElement | null>(null);
  const land = React.useCallback(() => {
    const button = pressed.current;
    if (!button) return;
    const at = document.activeElement;
    // The person moved on while a slow action ran, so its result leaves focus where they are.
    if (button.isConnected) { if (at && at !== document.body && at !== button) pressed.current = null; return; }
    pressed.current = null;
    if (!at || at === document.body) titleRef.current?.focus();
  }, []);
  React.useLayoutEffect(land);
  // An action that returns a Promise holds every action until it settles. The ref answers a second press in the same
  // frame, before the busy render.
  const [busy, setBusy] = React.useState(false);
  const busyRef = React.useRef(false);
  const run = (button: HTMLElement, onSelect: AgentChangesAction['onSelect']) => {
    if (busyRef.current) return;
    pressed.current = button;
    const result = flushSync(onSelect);
    land();
    if (!isThenable(result)) return;
    busyRef.current = true;
    setBusy(true);
    const done = () => { busyRef.current = false; setBusy(false); };
    // `finally` passes a rejection on, so it surfaces as the caller's own Promise would.
    void Promise.resolve(result).finally(done);
  };
  // A new state is said once, politely, when the agent changed it with focus elsewhere. After the person's own action
  // focus is on the title, which reads it with its description.
  const stateWord = state[props.state];
  const [said, setSaid] = React.useState('');
  const shown = React.useRef(props.state);
  React.useEffect(() => {
    if (shown.current === props.state) return;
    shown.current = props.state;
    setSaid(titleRef.current === document.activeElement ? '' : `${stateWord}: ${titleRef.current?.textContent ?? ''}`);
  }, [props.state, stateWord]);
  const pending = props.state === 'proposed' || props.state === 'needs-you';
  return (
    <Collapsible.Root
      open={open}
      onOpenChange={setOpen}
      render={<section aria-labelledby={titleId} aria-busy={busy || undefined} />}
      className={cn('ld-agent', pending ? 'ld-agent-pending' : 'ld-agent-made', `ld-agent-${props.state}`, props.className)}
    >
      <p className="ld-sr-only" role="status" aria-live="polite">{said}</p>
      <div className="ld-agent-head">
        <span className="ld-agent-badge" aria-hidden="true">{props.icon || <AgentGlyph />}</span>
        <div className="ld-agent-text">
          <H ref={titleRef} id={titleId} aria-describedby={summaryId} tabIndex={-1} className="ld-agent-title">{props.title}</H>
          <p id={summaryId} className="ld-agent-summary">
            <StatusText tone={TONE[props.state]}>{state[props.state]}</StatusText>
            {props.summary ? <> · {props.summary}</> : null}
          </p>
        </div>
        <div className="ld-agent-actions">
          {props.changes.length ? (
            <Collapsible.Trigger render={<Button variant="plain" size="sm" />}>{open ? l.hide : l.show}</Collapsible.Trigger>
          ) : null}
          {/* Keyed by state too, so a label two states share is a new button, and focus follows the new state. */}
          {props.actions?.map((a, i) => <Action key={`${props.state} ${i} ${a.label}`} action={a} run={run} busy={busy} titleRef={titleRef} cancel={l.cancel} />)}
        </div>
      </div>
      {props.changes.length ? (
        <Collapsible.Panel hiddenUntilFound className="ld-agent-panel">
          <ul className="ld-agent-list">
            {props.changes.map((c) => (
              <li key={c.id} className="ld-agent-change">
                <span className="ld-agent-change-title">{c.title}</span>
                {c.detail ? <span className="ld-agent-change-detail">{c.detail}</span> : null}
                {c.before != null || c.after != null ? (
                  <span className="ld-agent-diff">
                    {c.before != null ? <del><span className="ld-sr-only">{l.was} </span>{c.before}</del> : null}
                    {c.before != null && c.after != null ? <span aria-hidden="true"> → </span> : null}
                    {c.after != null ? <ins><span className="ld-sr-only">{c.before != null ? ', ' : ''}{l.now} </span>{c.after}</ins> : null}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </Collapsible.Panel>
      ) : null}
    </Collapsible.Root>
  );
}

const isThenable = (v: unknown): v is PromiseLike<unknown> =>
  typeof v === 'object' && v !== null && typeof (v as { then?: unknown }).then === 'function';

interface ActionProps {
  action: AgentChangesAction;
  run: (button: HTMLElement, onSelect: AgentChangesAction['onSelect']) => void;
  /** Another action's Promise is pending: this one is `aria-disabled`, keeps focus, and doesn't open its dialog. */
  busy: boolean;
  titleRef: React.RefObject<HTMLHeadingElement | null>;
  cancel: string;
}

function Action({ action: a, run, busy, titleRef, cancel }: ActionProps) {
  const variant = a.tone === 'primary' ? 'filled' : 'gray';
  const tone = a.tone === 'critical' ? 'critical' : undefined;
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  // Focus returns to the button that asked, or, when a yes took it away with the old state, to the title.
  const [finalFocus] = React.useState<React.RefObject<HTMLElement | null>>(() => ({
    get current() { return triggerRef.current?.isConnected ? triggerRef.current : titleRef.current; },
    set current(_) { /* read only */ },
  }));
  const [open, setOpen] = React.useState(false);
  if (!a.confirm) return <Button size="sm" variant={variant} tone={tone} aria-disabled={busy || undefined} onClick={(e) => run(e.currentTarget, a.onSelect)}>{a.label}</Button>;
  return (
    <AlertDialog
      trigger={<Button ref={triggerRef} size="sm" variant={variant} tone={tone} aria-disabled={busy || undefined}>{a.label}</Button>}
      open={open}
      onOpenChange={(next) => setOpen(next && !busy)}
      title={a.confirm.title}
      description={a.confirm.description}
      confirmLabel={a.confirm.confirmLabel}
      cancelLabel={cancel}
      tone={a.tone === 'critical' ? 'critical' : 'primary'}
      onConfirm={() => { if (triggerRef.current) run(triggerRef.current, a.onSelect); else a.onSelect(); }}
      finalFocus={finalFocus}
    />
  );
}

/** AgentMark's own words. Override any of them through `labels`; the rest stay English. */
export interface AgentMarkLabels {
  /** The mark's words, from who changed it and, when given, the old value as text. */
  changed: (p: { by: string; was?: React.ReactNode }) => React.ReactNode;
}

export const agentMarkLabels: AgentMarkLabels = {
  changed: ({ by, was }) => <>Changed by {by}{was != null ? <>, was {was}</> : null}</>,
};

export interface AgentMarkProps {
  /** Who changed it, as the product names the agent. Default “the assistant”. */
  by?: string;
  /** The value before the change, so the person can judge it without opening anything. */
  was?: React.ReactNode;
  /** The agent's own `<svg>` icon or `<img>` in place of the spark, at the size of the text. Hidden from assistive tech, as `by` names it. */
  icon?: React.ReactNode;
  /** Words to use in place of the English defaults in `agentMarkLabels`. */
  labels?: Partial<AgentMarkLabels>;
  className?: string;
}

/**
 * A quiet mark on a row or field an agent changed: the spark, “Changed by the assistant” and, with `was`, the old
 * value. A `<span>` that takes the size of the text around it and wraps with it, so it fits a ListRow's `subtitle` or
 * a field's description.
 */
export function AgentMark({ by = 'the assistant', was, icon, labels, className }: AgentMarkProps) {
  const l = withLabels(agentMarkLabels, labels);
  return (
    <span className={cn('ld-agent-mark', className)}>
      {icon ? <span className="ld-agent-mark-icon" aria-hidden="true">{icon}</span> : <AgentGlyph />}
      <span>{l.changed({ by, was })}</span>
    </span>
  );
}
