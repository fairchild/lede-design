import type * as React from 'react';
import type { ChatLabels } from './chat-labels';
import type { ChatMessageData, ChatPart, ChatStatus } from './chat-messages';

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
