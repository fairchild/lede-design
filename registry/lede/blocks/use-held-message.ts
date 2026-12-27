'use client';

import * as React from 'react';
import type { ChatLabels } from './chat-labels';

interface HeldMessage { text: string; files?: FileList; waitsForPress: boolean }
interface HeldMessageOptions {
  isReplying: boolean;
  isDraftEmpty: boolean;
  labels: ChatLabels;
  send: (text: string, files?: FileList) => void;
}

export function useHeldMessage({ isReplying, isDraftEmpty, labels, send }: HeldMessageOptions) {
  const [held, setHeld] = React.useState<HeldMessage>();
  const [note, setNote] = React.useState('');

  const hold = (text: string, files?: FileList) => {
    setHeld({ text, files, waitsForPress: false });
    setNote(held && held.text !== text ? labels.heldInstead(text, held.text) : labels.held(text));
  };

  const cancel = () => {
    setHeld(undefined);
    setNote(held ? labels.canceled(held.text) : '');
    return held;
  };

  const settleAfterSend = (sentText: string, replacesHeld: boolean) => {
    const keepsWaiting = held?.waitsForPress && !replacesHeld && held.text !== sentText;
    if (keepsWaiting) return hold(held.text, held.files);
    setHeld(undefined);
    setNote('');
  };

  const release = () => {
    if (!held) return setNote('');
    if (held.waitsForPress) return;
    if (isDraftEmpty) return send(held.text, held.files);
    setHeld({ ...held, waitsForPress: true });
    setNote(labels.ready(held.text));
  };

  const wasReplying = React.useRef(isReplying);
  React.useEffect(() => {
    const replyEnded = wasReplying.current && !isReplying;
    wasReplying.current = isReplying;
    if (replyEnded) release();
  });

  return { held, note, hold, cancel, settleAfterSend };
}
