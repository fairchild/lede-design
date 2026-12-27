'use client';

import * as React from 'react';
import { Collapsible } from '@base-ui/react/collapsible';
import { Button } from '../button';
import { CodeBlock } from '../code-block';
import { StatusText, type StatusTone } from '../status-text';
import { cn, withLabels } from '../cn';
import { chatLabels, type ChatLabels } from './chat-labels';
import { describeTool, toolQuestion, type ChatToolPart } from './chat-messages';
import type { ChatProps } from './chat-props';

const Chevron = () => (
  <svg className="ld-chat-chevron" viewBox="0 0 8 14" fill="none" aria-hidden="true">
    <path d="M1.5 1.5 6.5 7l-5 5.5" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export interface ChatReasoningProps {
  text: string;
  /** Whether the model is still thinking. It opens while it does and closes when it ends, until the person toggles it. */
  live?: boolean;
  /** How long it thought, for “Thought for 4 seconds”. Measured from when it began, when not given. */
  seconds?: number;
  labels?: Partial<ChatLabels>;
}

function useSecondsLive(live: boolean) {
  const beganAt = React.useRef<number>(undefined);
  const [seconds, setSeconds] = React.useState<number>();
  React.useEffect(() => {
    if (!live) return;
    beganAt.current ??= Date.now();
    return () => setSeconds(Math.max(1, Math.round((Date.now() - beganAt.current!) / 1000)));
  }, [live]);
  return seconds;
}

/** A model's reasoning, one line that opens to the text: open while it streams and closed after. */
export function ChatReasoning(props: ChatReasoningProps) {
  const { text, live = false } = props;
  const labels = withLabels(chatLabels, props.labels);
  const [chosenOpen, setChosenOpen] = React.useState<boolean>();
  const secondsLive = useSecondsLive(live);
  return (
    <Collapsible.Root className="ld-chat-reasoning" open={chosenOpen ?? live} onOpenChange={setChosenOpen}>
      <Collapsible.Trigger className="ld-chat-step-head">
        <Chevron />
        <span className={cn('ld-chat-step-verb', live && 'ld-chat-shimmer')}>{live ? labels.reasoningLive : labels.reasoningDone(props.seconds ?? secondsLive)}</span>
      </Collapsible.Trigger>
      <Collapsible.Panel className="ld-chat-step-panel">
        <p className="ld-chat-reasoning-text">{text}</p>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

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

type StepState = keyof ChatLabels['tool'];
interface StepProps { part: ChatToolPart; live: boolean; answerable: boolean; onApproval?: ChatProps['onApproval']; labels: ChatLabels }

const TONES: Partial<Record<StepState, StatusTone>> = { needsYou: 'caution', done: 'positive', failed: 'critical' };

const stepStates = (part: ChatToolPart, live: boolean, answerable: boolean): Record<ChatToolPart['state'], StepState> => ({
  'input-streaming': 'preparing',
  'input-available': live ? 'running' : 'waiting',
  'approval-requested': answerable ? 'needsYou' : 'unanswered',
  'approval-responded': part.approval?.approved ? 'allowed' : 'denied',
  'output-available': 'done',
  'output-error': 'failed',
  'output-denied': 'denied',
});

const asText = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value, null, 2) ?? '');

function StepDetail({ part, call }: { part: ChatToolPart; call: string }) {
  return (
    <Collapsible.Panel className="ld-chat-step-panel">
      {part.input !== undefined ? <CodeBlock title={`${call}: input`} overflow="wrap">{asText(part.input)}</CodeBlock> : null}
      {part.output !== undefined ? <CodeBlock title={`${call}: output`} overflow="wrap">{asText(part.output)}</CodeBlock> : null}
      {part.errorText ? <p className="ld-chat-step-error">{part.errorText}</p> : null}
    </Collapsible.Panel>
  );
}

function StepApproval({ question, onAnswer, labels }: { question: string; onAnswer: (approved: boolean) => void; labels: ChatLabels }) {
  return (
    <div className="ld-chat-ask" role="group" aria-label={labels.allowQuestion(question)}>
      <p>{labels.allowQuestion(question)}</p>
      <div className="ld-chat-ask-actions">
        <Button size="sm" variant="filled" aria-label={`${labels.allow} ${question}`} onClick={() => onAnswer(true)}>{labels.allow}</Button>
        <Button size="sm" aria-label={`${labels.deny} ${question}`} onClick={() => onAnswer(false)}>{labels.deny}</Button>
      </div>
    </div>
  );
}

function ChatStep({ part, live, answerable, onApproval, labels }: StepProps) {
  const { verb, subject } = describeTool(part);
  const state = stepStates(part, live, answerable)[part.state];
  const trigger = React.useRef<HTMLButtonElement>(null);
  const wasAnsweredHere = React.useRef(false);
  const opens = [part.input, part.output, part.errorText].some((detail) => detail !== undefined);
  const { approval } = part;

  React.useEffect(() => {
    if (!wasAnsweredHere.current || part.state === 'approval-requested') return;
    wasAnsweredHere.current = false;
    trigger.current?.focus();
  }, [part.state]);

  const answer = (approved: boolean) => {
    wasAnsweredHere.current = true;
    void onApproval?.({ id: approval!.id, approved });
  };

  return (
    <li className="ld-chat-step" data-state={part.state}>
      <Collapsible.Root>
        <Collapsible.Trigger ref={trigger} className="ld-chat-step-head" disabled={!opens} aria-disabled={!opens || undefined}>
          {opens ? <Chevron /> : <span className="ld-chat-chevron" aria-hidden="true" />}
          <span className={cn('ld-chat-step-verb', ['preparing', 'running'].includes(state) && 'ld-chat-shimmer')}>{verb}</span>
          {subject ? <span className="ld-chat-step-subject">{subject}</span> : null}
          <StatusText tone={TONES[state] ?? 'neutral'} className="ld-chat-step-state">{labels.tool[state]}</StatusText>
        </Collapsible.Trigger>
        <StepDetail part={part} call={subject ? `${verb} ${subject}` : verb} />
      </Collapsible.Root>
      {state === 'needsYou' && approval && onApproval ? <StepApproval question={toolQuestion(part)} onAnswer={answer} labels={labels} /> : null}
    </li>
  );
}

/**
 * A run of tool calls as a list of steps. Each is one line, its verb, what it acted on and its state in words, which
 * opens to its input and output. A call that waits for the person asks right in the list, with Allow and Deny.
 */
export function ChatSteps({ parts, live = false, answerable = true, onApproval, labels }: ChatStepsProps) {
  const words = withLabels(chatLabels, labels);
  return (
    <ol className="ld-chat-steps">
      {parts.map((part) => <ChatStep key={part.toolCallId} part={part} live={live} answerable={answerable} onApproval={onApproval} labels={words} />)}
    </ol>
  );
}
