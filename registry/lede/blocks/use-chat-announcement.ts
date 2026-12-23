'use client';

import * as React from 'react';
import { firstSentence, toolQuestion, waitsForAnswer, type ChatMessageData } from './chat-messages';
import type { ChatLabels } from './chat-labels';

type Phase = 'replying' | 'failed' | 'settled';

interface Announced {
  isReplying: boolean;
  hasFailed: boolean;
  failureReason?: string;
  wasStopped: boolean;
  reply?: ChatMessageData;
  assistant: string;
  labels: ChatLabels;
}

function phaseOf({ isReplying, hasFailed }: Announced): Phase {
  if (hasFailed) return 'failed';
  return isReplying ? 'replying' : 'settled';
}

function howItEnded({ wasStopped, reply, assistant, labels }: Announced) {
  const waiting = reply && waitsForAnswer(reply);
  if (waiting) return labels.allowQuestion(toolQuestion(waiting));
  if (wasStopped) return labels.stopped;
  return reply ? labels.replied(assistant, firstSentence(reply)) : '';
}

const failedInWords = (labels: ChatLabels, reason?: string) => (reason ? labels.failedBecause(reason) : labels.failed);

export function useChatAnnouncement(now: Announced) {
  const [said, setSaid] = React.useState('');
  const failure = failedInWords(now.labels, now.failureReason);
  const phase = phaseOf(now);
  const saidPhase = React.useRef<Phase>('settled');
  React.useEffect(() => {
    if (saidPhase.current === phase) return;
    saidPhase.current = phase;
    const sentences: Record<Phase, () => string> = {
      replying: () => now.labels.replying(now.assistant),
      failed: () => failure,
      settled: () => howItEnded(now),
    };
    setSaid(sentences[phase]());
  });
  return { said, failure };
}
