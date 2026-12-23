'use client';

import * as React from 'react';
import type { ChatMessageData, ChatStatus } from './chat-messages';

export type ReplyEnding = 'stopped' | 'failed';

interface Conversation {
  messages: ChatMessageData[];
  status: ChatStatus;
  error?: Error;
  failure?: (message: ChatMessageData) => string | undefined;
}

export function useReplyOutcome({ messages, status, error, failure }: Conversation) {
  const [endings, setEndings] = React.useState<Record<string, ReplyEnding>>({});
  const last = messages.at(-1);
  const reply = last?.role === 'assistant' ? last : undefined;
  const question = reply ? messages.at(-2) : last;
  const wasStopped = [reply?.id, question?.id].some((id) => id !== undefined && endings[id] === 'stopped');

  const mark = (messageId: string, ending: ReplyEnding) => setEndings((all) => ({ ...all, [messageId]: ending }));
  const forget = (messageId: string) => setEndings(({ [messageId]: _forgotten, ...others }) => others);

  const emptyReason = status === 'ready' && reply && !wasStopped ? failure?.(reply) : undefined;
  const hasFailed = status === 'error' || !!emptyReason;
  const failedId = hasFailed ? last?.id : undefined;
  React.useEffect(() => { if (failedId) mark(failedId, 'failed'); }, [hasFailed]);

  return { endings, reply, mark, forget, failedId, failureReason: status === 'error' ? error?.message : emptyReason };
}
