/** Chat's own words. Override any of them through `labels`; the rest stay English. */
export interface ChatLabels {
  /** Names the scrolling conversation. */
  conversation: string;
  /** The composer's label, read by assistive tech, and its placeholder's start. */
  message: string;
  /** How the composer's keys work, read after its label. */
  keys: string;
  send: string;
  stop: string;
  attach: string;
  /** Names the button that takes an attached file off the message. */
  remove: (file: string) => string;
  /** Who the person is, as each of their messages' heading. */
  you: string;
  /** Shown while the reply hasn't begun. */
  thinking: string;
  replying: (assistant: string) => string;
  replied: (assistant: string, firstSentence: string) => string;
  stopped: string;
  failed: string;
  /** Says why the latest reply failed, beside Try again and in what's announced. */
  failedBecause: (reason: string) => string;
  tryAgain: string;
  copy: string;
  copied: string;
  retry: string;
  edit: string;
  /** Above the composer while the person edits an earlier message. */
  editing: string;
  cancel: string;
  /** The button that comes back to the end of the conversation after the person scrolled away. */
  latest: string;
  /** A reasoning part's trigger while the model thinks, then after. */
  reasoningLive: string;
  reasoningDone: (seconds?: number) => string;
  sources: string;
  /** A tool call's state in words, after its verb. */
  tool: Record<'preparing' | 'running' | 'waiting' | 'needsYou' | 'unanswered' | 'allowed' | 'done' | 'failed' | 'denied', string>;
  allow: string;
  deny: string;
  /** Asks the person to allow a tool call, such as “Allow Ran npm test?”. */
  allowQuestion: (call: string) => string;
  /** Names the list of suggested prompts. */
  suggestions: string;
  /** Says a message waits for the reply that streams. */
  held: (text: string) => string;
  /** Says a message waits in place of one that waited before. */
  heldInstead: (text: string, before: string) => string;
  /** Says the person canceled a waiting message. */
  canceled: (text: string) => string;
  /** Says a waiting message waits for its own button, since the person has typed in the composer. */
  ready: (text: string) => string;
  /** The button that sends a waiting message. */
  sendHeld: (text: string) => string;
}

export const chatLabels: ChatLabels = {
  conversation: 'Conversation',
  message: 'Message',
  keys: 'Enter sends, and Shift+Enter starts a new line.',
  send: 'Send',
  stop: 'Stop',
  attach: 'Attach files',
  remove: (file) => `Remove ${file}`,
  you: 'You',
  thinking: 'Thinking…',
  replying: (a) => `${a} is replying.`,
  replied: (a, s) => (s ? `${a} replied: ${s}` : `${a} replied.`),
  stopped: 'You stopped this reply.',
  failed: 'This reply failed.',
  failedBecause: (reason) => `The reply failed: ${reason}`,
  tryAgain: 'Try again',
  copy: 'Copy',
  copied: 'Copied',
  retry: 'Retry',
  edit: 'Edit',
  editing: 'Editing your message. Send replaces it and the replies after it.',
  cancel: 'Cancel',
  latest: 'Jump to latest',
  reasoningLive: 'Thinking',
  reasoningDone: (s) => (s ? `Thought for ${s} ${s === 1 ? 'second' : 'seconds'}` : 'Reasoning'),
  sources: 'Sources',
  tool: { preparing: 'Preparing', running: 'Running', waiting: 'Waiting', needsYou: 'Needs you', unanswered: 'Not answered', allowed: 'Allowed', done: 'Done', failed: 'Failed', denied: 'Denied' },
  allow: 'Allow',
  deny: 'Deny',
  allowQuestion: (call) => `Allow ${call}?`,
  suggestions: 'Suggestions',
  held: (t) => `Next, once this reply ends: “${t}”.`,
  heldInstead: (t, before) => `Next, once this reply ends: “${t}”, in place of “${before}”.`,
  canceled: (t) => `You canceled “${t}”.`,
  ready: (t) => `“${t}” is ready to send, and your message stays in the composer.`,
  sendHeld: (t) => `Send “${t}”`,
};
