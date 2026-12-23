import * as React from 'react';
import { latestQuestion, type ChatMessageData, type ChatPart, type ChatStatus } from '@lede/blocks/chat-messages';
import type { ChatSend } from '@lede/blocks/chat';
import { replyTo, type Reply, type Step } from './chat-script';

const THINKING_TIME = 500;
const TOOL_TIME = 700;
const WORD_TIME = 28;

type TextStep = Exclude<Step, { tool: string }>;
type ToolStep = Extract<Step, { tool: string }>;

interface Stage {
  show: (key: string, part: ChatPart) => void;
  pause: (time: number) => Promise<void>;
  askPerson: (approvalId: string) => Promise<boolean>;
  isInstant: boolean;
  dropsConnection: boolean;
}

let lastId = 0;
const newId = (kind: string) => `${kind}-${++lastId}`;

const wordsOf = (text: string) => text.match(/\S+\s*|\s+/g) ?? [];

function pauseUnlessStopped(time: number, stopped: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, time);
    stopped.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(stopped.reason);
    });
  });
}

async function streamWords(key: string, step: TextStep, { show, pause, isInstant, dropsConnection }: Stage) {
  const type = 'reasoning' in step ? 'reasoning' : 'text';
  const words = wordsOf('reasoning' in step ? step.reasoning : step.text);
  const arriving = dropsConnection ? words.slice(0, words.length / 2) : words;
  let text = '';
  for (const word of isInstant ? [arriving.join('')] : arriving) {
    text += word;
    show(key, { type, text, state: 'streaming' });
    await pause(WORD_TIME);
  }
  if (dropsConnection) throw new Error('The connection dropped partway through the reply.');
  show(key, { type, text, state: 'done' });
}

async function callTool(key: string, step: ToolStep, { show, pause, askPerson }: Stage) {
  const call = { type: `tool-${step.tool}`, toolCallId: newId('call'), input: step.input };
  show(key, { ...call, state: 'input-available' } as ChatPart);
  await pause(TOOL_TIME);
  if (step.deniedText) {
    const approval = { id: newId('approval') };
    show(key, { ...call, state: 'approval-requested', approval } as ChatPart);
    const approved = await askPerson(approval.id);
    show(key, { ...call, state: 'approval-responded', approval: { ...approval, approved } } as ChatPart);
    await pause(THINKING_TIME);
    if (!approved) {
      show(key, { ...call, state: 'output-denied' } as ChatPart);
      return { wasDenied: true };
    }
  }
  show(key, { ...call, state: 'output-available', output: step.output } as ChatPart);
  return { wasDenied: false };
}

async function perform(reply: Reply, stage: Stage) {
  for (const [index, step] of reply.steps.entries()) {
    const key = `step-${index}`;
    if (!('tool' in step)) {
      await streamWords(key, step, stage);
      continue;
    }
    const { wasDenied } = await callTool(key, step, stage);
    if (wasDenied) return streamWords('denied', { text: step.deniedText! }, stage);
  }
}

const toFilePart = (file: File): ChatPart => ({ type: 'file', mediaType: file.type || 'application/octet-stream', url: URL.createObjectURL(file), filename: file.name });

const settled = (part: ChatPart) => ('state' in part && part.state === 'streaming' ? { ...part, state: 'done' } as ChatPart : part);

export interface ScriptedChatOptions {
  /** How fast replies stream: 1 is a model’s pace, and 0 is instant, for tests. Default 1. */
  speed?: number;
  /** Messages to start from. */
  initial?: ChatMessageData[];
}

/** A stand-in for the AI SDK’s `useChat()`, with the same messages, status and callbacks, that answers from a script. */
export function useScriptedChat({ speed = 1, initial = [] }: ScriptedChatOptions = {}) {
  const [messages, setMessages] = React.useState(initial);
  const [status, setStatus] = React.useState<ChatStatus>('ready');
  const [error, setError] = React.useState<Error>();
  const performance = React.useRef<AbortController>(undefined);
  const approvals = React.useRef(new Map<string, (approved: boolean) => void>());
  const droppedReplies = React.useRef(new Set<Reply>());

  const answer = async (conversation: ChatMessageData[]) => {
    const reply = replyTo(latestQuestion(conversation)!);
    const replyId = newId('reply');
    const parts = new Map<string, ChatPart>();
    performance.current?.abort();
    const { signal } = performance.current = new AbortController();
    const pause = (time: number) => pauseUnlessStopped(time * speed, signal);
    const dropsConnection = !!reply.dropsConnectionOnce && !droppedReplies.current.has(reply);

    const show = (key: string, part: ChatPart) => {
      parts.set(key, part);
      setMessages([...conversation, { id: replyId, role: 'assistant', parts: [...parts.values()] }]);
    };
    const askPerson = async (approvalId: string) => {
      setStatus('ready');
      const approved = await new Promise<boolean>((resolve) => approvals.current.set(approvalId, resolve));
      setStatus('streaming');
      return approved;
    };

    setMessages(conversation);
    setError(undefined);
    setStatus('submitted');
    try {
      await pause(THINKING_TIME);
      setStatus('streaming');
      await perform(reply, { show, pause, askPerson, isInstant: speed === 0, dropsConnection });
      setStatus('ready');
    } catch (failure) {
      if (signal.aborted) return;
      droppedReplies.current.add(reply);
      setError(failure as Error);
      setStatus('error');
    }
  };

  const sendMessage = ({ text, files, messageId }: ChatSend) => {
    const replacedAt = messages.findIndex((message) => message.id === messageId);
    const before = replacedAt === -1 ? messages : messages.slice(0, replacedAt);
    const parts: ChatPart[] = [...Array.from(files ?? [], toFilePart), { type: 'text', text }];
    void answer([...before, { id: messageId ?? newId('question'), role: 'user', parts }]);
  };

  const regenerate = ({ messageId }: { messageId?: string } = {}) => {
    const replyAt = messages.findIndex((message) => message.id === (messageId ?? messages.at(-1)?.id) && message.role === 'assistant');
    void answer(replyAt === -1 ? messages : messages.slice(0, replyAt));
  };

  const stop = () => {
    performance.current?.abort();
    setMessages((all) => all.map((message) => ({ ...message, parts: message.parts.map(settled) })));
    setStatus('ready');
  };

  const addToolApprovalResponse = ({ id, approved }: { id: string; approved: boolean }) => approvals.current.get(id)?.(approved);

  return { messages, status, error, sendMessage, stop, regenerate, addToolApprovalResponse };
}
