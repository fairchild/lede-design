'use client';

import * as React from 'react';
import { Button } from '../button';
import { withLabels } from '../cn';
import { chatLabels, type ChatLabels } from './chat-labels';
import { ChatMarkdown } from './chat-markdown';
import {
  excerpt, isFilePart, isReasoningPart, isSourcePart, isTextPart, isToolPart, waitsForAnswer,
  type ChatFilePart, type ChatMessageData, type ChatPart, type ChatSourcePart, type ChatToolPart,
} from './chat-messages';
import type { ChatProps } from './chat-props';
import { ChatReasoning, ChatSteps } from './chat-steps';

export interface ChatMessageAction {
  /** A verb, such as “Copy”. The button's name adds what it acts on. */
  label: string;
  /** Shown in place of `label` for a moment once `onSelect` succeeds, such as “Copied”. */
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
  /** Quiet buttons under it once it's done, such as Copy and Retry. An empty list keeps their room. */
  actions?: ChatMessageAction[];
  headingLevel?: 2 | 3 | 4 | 5;
  renderPart?: ChatProps['renderPart'];
  renderAfter?: ChatProps['renderAfter'];
  /** Whether its tool calls that wait can still be answered: false once the person has asked past it. Default `true`. */
  answerable?: boolean;
  onApproval?: ChatProps['onApproval'];
  labels?: Partial<ChatLabels>;
}

const COPIED_FOR = 2000;
const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

type PartGroup = { key: string; steps: ChatToolPart[] } | { key: string; part: ChatPart; custom: React.ReactNode | undefined };

function groupParts(parts: ChatPart[], drawCustom: (part: ChatPart) => React.ReactNode | undefined): PartGroup[] {
  const groups: PartGroup[] = [];
  parts.forEach((part, index) => {
    const custom = drawCustom(part);
    const previous = groups.at(-1);
    if (custom !== undefined || !isToolPart(part)) groups.push({ key: `part-${index}`, part, custom });
    else if (previous && 'steps' in previous) previous.steps.push(part);
    else groups.push({ key: `steps-${index}`, steps: [part] });
  });
  return groups;
}

function siteOf(url: string) {
  try {
    return new URL(url).hostname || url;
  } catch {
    return url;
  }
}

function SourceLinks({ sources, title }: { sources: ChatSourcePart[]; title: string }) {
  if (!sources.length) return null;
  return (
    <div className="ld-chat-sources">
      <p className="ld-chat-sources-title">{title}</p>
      <ul>{sources.map((source) => <li key={source.sourceId}><a href={source.url}>{source.title || siteOf(source.url)}</a></li>)}</ul>
    </div>
  );
}

function AttachedFile({ part }: { part: ChatFilePart }) {
  if (part.mediaType.startsWith('image/')) return <img className="ld-chat-image" src={part.url} alt={part.filename ?? ''} />;
  return <a className="ld-chat-file" href={part.url} download={part.filename}>{part.filename ?? part.mediaType}</a>;
}

interface MessagePartProps { part: ChatPart; isMine: boolean; live: boolean; headingLevel: number; labels: ChatLabels }

function MessagePart({ part, isMine, live, headingLevel, labels }: MessagePartProps) {
  if (isFilePart(part)) return <AttachedFile part={part} />;
  if (isTextPart(part) && isMine) return part.text ? <p className="ld-chat-text">{part.text}</p> : null;
  const isArriving = live && 'state' in part && part.state !== 'done';
  if (isTextPart(part)) return <ChatMarkdown headingLevel={Math.min(6, headingLevel + 1) as 3} streaming={isArriving}>{part.text}</ChatMarkdown>;
  if (isReasoningPart(part)) return <ChatReasoning text={part.text} live={live && part.state !== 'done'} labels={labels} />;
  return null;
}

function MessageActions({ actions, target }: { actions: ChatMessageAction[]; target: string }) {
  const [doneLabel, setDoneLabel] = React.useState<string>();
  React.useEffect(() => {
    if (!doneLabel) return;
    const timer = setTimeout(() => setDoneLabel(undefined), COPIED_FOR);
    return () => clearTimeout(timer);
  }, [doneLabel]);

  const press = async (action: ChatMessageAction) => {
    try {
      await action.onSelect();
      setDoneLabel(action.done && action.label);
    } catch {
      setDoneLabel(undefined);
    }
  };
  return (
    <div className="ld-chat-actions">
      {actions.map((action) => {
        const word = (action.label === doneLabel && action.done) || action.label;
        return <Button key={action.label} size="sm" variant="plain" aria-label={`${word} ${target}`.trim()} onClick={() => press(action)}>{word}</Button>;
      })}
    </div>
  );
}

/**
 * One message as an `<article>` named by its heading, the author and time. The person's words sit in a bubble at the
 * end of the line; a reply's parts follow its avatar in order, with runs of tool calls drawn as one list of steps.
 */
export function ChatMessage(props: ChatMessageProps) {
  const { message, author, avatar, time, live = false, ending, actions, headingLevel = 2, renderPart, renderAfter, answerable = true, onApproval } = props;
  const labels = withLabels(chatLabels, props.labels);
  const Heading = `h${headingLevel}` as 'h2';
  const headingId = React.useId();
  const isMine = message.role === 'user';
  const isUnfinished = live || (answerable && !!waitsForAnswer(message));
  const groups = groupParts(message.parts, (part) => renderPart?.(part, message, { live }));

  const drawGroup = (group: PartGroup) => {
    if ('steps' in group) return <ChatSteps key={group.key} parts={group.steps} live={live} answerable={answerable} onApproval={onApproval} labels={labels} />;
    if (group.custom !== undefined) return <React.Fragment key={group.key}>{group.custom}</React.Fragment>;
    return <MessagePart key={group.key} part={group.part} isMine={isMine} live={live} headingLevel={headingLevel} labels={labels} />;
  };

  return (
    <article className="ld-chat-msg" data-role={message.role} data-message-id={message.id} aria-labelledby={headingId} aria-busy={live || undefined}>
      {avatar}
      <div className="ld-chat-body">
        <div className={isMine ? 'ld-chat-bubble' : 'ld-chat-parts'}>
          <Heading id={headingId} className="ld-chat-author">
            {author}
            {time ? <> · <time dateTime={time.toISOString()}>{clock.format(time)}</time></> : null}
          </Heading>
          {groups.map(drawGroup)}
          <SourceLinks sources={message.parts.filter(isSourcePart)} title={labels.sources} />
        </div>
        {renderAfter?.(message, { live })}
        {ending ? <p className="ld-chat-ending">{labels[ending]}</p> : null}
        {actions ? <MessageActions actions={isUnfinished ? [] : actions} target={excerpt(message)} /> : null}
      </div>
    </article>
  );
}
