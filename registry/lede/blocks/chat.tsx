'use client';

import * as React from 'react';
import { Avatar } from '../avatar';
import { Button } from '../button';
import { StatusText } from '../status-text';
import { cn, withLabels } from '../cn';
import { ChatComposer } from './chat-composer';
import { isEscape } from './chat-keys';
import { chatLabels } from './chat-labels';
import { ChatMessage, type ChatMessageAction } from './chat-message';
import { messageText, waitsForAnswer, type ChatMessageData } from './chat-messages';
import type { ChatProps, ChatSend } from './chat-props';
import { useChatAnnouncement } from './use-chat-announcement';
import { useChatDraft } from './use-chat-draft';
import { useChatFocus } from './use-chat-focus';
import { useChatScroll } from './use-chat-scroll';
import { useHeldMessage } from './use-held-message';
import { useReplyOutcome } from './use-reply-outcome';

export { ChatComposer, type ChatComposerProps } from './chat-composer';
export { chatLabels, type ChatLabels } from './chat-labels';
export { ChatMessage, type ChatMessageAction, type ChatMessageProps } from './chat-message';
export {
  describeTool, isFilePart, isReasoningPart, isSourcePart, isTextPart, isToolPart, messageText, toolName,
  type ChatFilePart, type ChatMessageData, type ChatPart, type ChatReasoningPart, type ChatSourcePart, type ChatStatus,
  type ChatTextPart, type ChatToolPart, type ChatToolState,
} from './chat-messages';
export type { ChatProps, ChatSend } from './chat-props';
export { ChatReasoning, ChatSteps, type ChatReasoningProps, type ChatStepsProps } from './chat-steps';

function useSendOnce(ask: ChatProps['ask'], send: (text: string) => void) {
  const sentKey = React.useRef<number | string>(undefined);
  React.useEffect(() => {
    if (!ask || sentKey.current === ask.key) return;
    sentKey.current = ask.key;
    send(ask.text);
  });
}

function Suggestions({ prompts, label, isHidden = false, onPick }: { prompts: string[]; label: string; isHidden?: boolean; onPick: (prompt: string) => void }) {
  return (
    <ul className="ld-chat-suggestions" aria-label={label} data-hidden={isHidden || undefined}>
      {prompts.map((prompt) => <li key={prompt}><Button size="sm" variant="tinted" onClick={() => onPick(prompt)}>{prompt}</Button></li>)}
    </ul>
  );
}

function ThinkingRow({ avatar, label }: { avatar: React.ReactNode; label: string }) {
  return (
    <div className="ld-chat-msg" data-role="assistant" aria-hidden="true">
      {avatar}
      <p className="ld-chat-thinking"><span>{label}</span><span className="ld-chat-dots"><span /><span /><span /></span></p>
    </div>
  );
}

/**
 * A conversation with an assistant and the composer under it, for `useChat()` or any source of the same message
 * shapes. Replies show Markdown, reasoning, tool calls with Allow and Deny, files and sources as they stream. The
 * conversation scrolls in its own region and fills the height its parent gives it.
 */
export function Chat(props: ChatProps) {
  const {
    messages, status, onSend, onStop, onRetry, onApproval, assistant = 'Assistant', assistantAvatar, time, empty,
    suggestions = [], keepSuggestions = false, renderPart, renderAfter, ask, autoFocus = false, attachments = false,
    headingLevel = 2, className,
  } = props;
  const labels = withLabels(chatLabels, props.labels);
  const isReplying = status === 'submitted' || status === 'streaming';
  const last = messages.at(-1);

  const composer = React.useRef<HTMLTextAreaElement>(null);
  const [sendCount, setSendCount] = React.useState(0);
  const { viewport, spacer, isAway, jumpToLatest } = useChatScroll(messages, isReplying, sendCount);
  const draft = useChatDraft(props, composer);
  const { editingId, startEdit, endEdit } = draft;
  const { endings, reply, mark, forget, failedId, failureReason } = useReplyOutcome(props);
  const { said, failure } = useChatAnnouncement({
    isReplying, hasFailed: !!failedId, failureReason, wasStopped: !!last && endings[last.id] === 'stopped', reply, assistant, labels,
  });
  const restFocus = useChatFocus({ autoFocus, composer, viewport, controlsShown: { stop: isReplying, tryAgain: !!failedId, jumpToLatest: isAway } });

  const deliver = (message: ChatSend, replacesHeld = false) => {
    void onSend?.(message);
    setSendCount((count) => count + 1);
    settleAfterSend(message.text, replacesHeld);
  };

  const sendNew = (typed: string, files?: FileList, replacesHeld = false) => {
    const text = typed.trim();
    if (!onSend || (!text && !files)) return;
    if (isReplying) hold(text, files);
    else deliver({ text, ...(files && { files }) }, replacesHeld);
  };

  const { held, note, hold, cancel, settleAfterSend } = useHeldMessage({ isReplying, isDraftEmpty: draft.isEmpty, labels, send: sendNew });
  useSendOnce(ask, (text) => sendNew(text, undefined, true));

  const sendFromComposer = (typed: string, files?: FileList) => {
    if (!editingId) return sendNew(typed, files);
    if (isReplying) return false;
    deliver({ text: typed.trim(), ...(files && { files }), messageId: editingId });
    forget(editingId);
    endEdit();
  };

  const sendAndRest = (text: string, files?: FileList) => {
    sendNew(text, files);
    restFocus();
  };

  const stop = () => {
    if (last) mark(last.id, 'stopped');
    void onStop?.();
  };

  const stopAndRest = () => {
    stop();
    restFocus();
  };

  const retry = (messageId?: string) => {
    if (last) forget(last.id);
    restFocus();
    void onRetry?.(messageId ? { messageId } : {});
  };

  const cancelEdit = () => {
    endEdit();
    composer.current?.focus();
  };

  const cancelHeld = () => {
    const canceled = cancel();
    if (canceled && draft.isEmpty) draft.setDraft({ text: canceled.text, files: Array.from(canceled.files ?? []) });
    composer.current?.focus();
  };

  const layers = [
    { isOpen: !!editingId, close: cancelEdit },
    { isOpen: !!held, close: cancelHeld },
    { isOpen: isReplying && !!onStop, close: stop },
  ];

  const backOut = (event: React.KeyboardEvent) => {
    if (!isEscape(event) || event.defaultPrevented) return;
    const topLayer = layers.find((layer) => layer.isOpen);
    if (!topLayer && event.target !== composer.current) return;
    event.preventDefault();
    topLayer?.close();
  };

  const backOutOfConversation = (event: React.KeyboardEvent) => {
    if (event.target === event.currentTarget) backOut(event);
  };

  const actionsFor = (message: ChatMessageData): ChatMessageAction[] => {
    const text = messageText(message);
    const isMine = message.role === 'user';
    const available: Array<ChatMessageAction & { isOffered: boolean }> = [
      { label: labels.edit, isOffered: isMine && !!onSend && !!text && !isReplying, onSelect: () => startEdit(message) },
      { label: labels.copy, done: labels.copied, isOffered: !isMine && !!text, onSelect: () => navigator.clipboard.writeText(text) },
      { label: labels.retry, isOffered: message === reply && !!onRetry && !isReplying, onSelect: () => retry(message.id) },
    ];
    return available.filter((action) => action.isOffered);
  };

  const avatar = <Avatar name={assistant} src={assistantAvatar} alt="" className="ld-chat-avatar" />;
  const isAsking = !!reply && !!waitsForAnswer(reply);
  const offersSuggestions = suggestions.length > 0 && !!onSend;

  const drawMessage = (message: ChatMessageData) => (
    <ChatMessage
      key={message.id}
      message={message}
      author={message.role === 'user' ? labels.you : assistant}
      avatar={message.role === 'user' ? undefined : avatar}
      time={time?.(message)}
      live={isReplying && message === reply}
      ending={message.id === failedId ? 'failed' : endings[message.id]}
      headingLevel={headingLevel}
      renderPart={renderPart}
      renderAfter={renderAfter}
      answerable={message === last}
      onApproval={onApproval}
      actions={actionsFor(message)}
      labels={labels}
    />
  );

  return (
    <div className={cn('ld-chat', className)} data-status={status}>
      <section ref={viewport} aria-label={labels.conversation} tabIndex={0} className="ld-chat-viewport" onKeyDown={backOutOfConversation}>
        <div className="ld-chat-content">
          {messages.length ? (
            <div className="ld-chat-messages">
              {messages.filter((message) => message.role !== 'system').map(drawMessage)}
              {status === 'submitted' && !reply ? <ThinkingRow avatar={avatar} label={labels.thinking} /> : null}
              {keepSuggestions && offersSuggestions && !isAsking ? <Suggestions prompts={suggestions} label={labels.suggestions} isHidden={isReplying} onPick={sendAndRest} /> : null}
            </div>
          ) : (
            <div className="ld-chat-empty">
              {empty}
              {offersSuggestions ? <Suggestions prompts={suggestions} label={labels.suggestions} onPick={sendAndRest} /> : null}
            </div>
          )}
          <div ref={spacer} className="ld-chat-spacer" aria-hidden="true" />
        </div>
      </section>
      {isAway ? <Button size="sm" variant="glass" className="ld-chat-latest" onClick={() => { jumpToLatest(); restFocus(); }}>{labels.latest}</Button> : null}
      <div className="ld-chat-foot" onKeyDown={backOut}>
        <p role="status" className="ld-sr-only">{said}</p>
        {failedId ? (
          <div className="ld-chat-failure">
            <StatusText tone="critical">{failure}</StatusText>
            {onRetry ? <Button size="sm" onClick={() => retry()}>{labels.tryAgain}</Button> : null}
          </div>
        ) : null}
        <p role="status" className={cn('ld-chat-note', !note && 'ld-sr-only')}>{note}</p>
        {held?.waitsForPress && !isReplying ? <Button size="sm" className="ld-chat-held" onClick={() => sendAndRest(held.text, held.files)}>{labels.sendHeld(held.text)}</Button> : null}
        {onSend ? (
          <ChatComposer
            ref={composer}
            value={draft.text}
            onValueChange={draft.setText}
            files={draft.files}
            onFilesChange={draft.setFiles}
            busy={isReplying}
            editing={!!editingId}
            onCancelEdit={cancelEdit}
            onSend={sendFromComposer}
            onStop={onStop && stopAndRest}
            escape={false}
            holdWhileBusy
            attachments={attachments}
            placeholder={`${labels.message} ${assistant}…`}
            labels={labels}
          />
        ) : null}
      </div>
    </div>
  );
}
