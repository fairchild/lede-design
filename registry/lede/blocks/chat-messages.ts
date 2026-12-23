/** Where a chat stands, as `useChat()` reports it: `'submitted'` until the reply's first part, then `'streaming'`. */
export type ChatStatus = 'ready' | 'submitted' | 'streaming' | 'error';

export interface ChatTextPart { type: 'text'; text: string; state?: 'streaming' | 'done' }
export interface ChatReasoningPart { type: 'reasoning'; text: string; state?: 'streaming' | 'done' }
/** Where a tool call stands, as the AI SDK names it. */
export type ChatToolState =
  | 'input-streaming' | 'input-available' | 'approval-requested' | 'approval-responded'
  | 'output-available' | 'output-error' | 'output-denied';
/** A tool call: `tool-<name>` for a typed tool, `dynamic-tool` with `toolName` for any other. */
export interface ChatToolPart {
  type: `tool-${string}` | 'dynamic-tool';
  toolCallId: string;
  toolName?: string;
  state: ChatToolState;
  input?: unknown;
  output?: unknown;
  errorText?: string;
  approval?: { id: string; approved?: boolean; reason?: string };
}
export interface ChatFilePart { type: 'file'; mediaType: string; url: string; filename?: string }
export interface ChatSourcePart { type: 'source-url'; sourceId: string; url: string; title?: string }
/** One part of a message. Parts Chat doesn't draw, such as `data-*` parts, go to `renderPart`. */
export type ChatPart = ChatTextPart | ChatReasoningPart | ChatToolPart | ChatFilePart | ChatSourcePart | { type: string };

export interface ChatMessageData {
  /** Unique in the conversation; keys the message. */
  id: string;
  role: 'system' | 'user' | 'assistant';
  parts: ChatPart[];
  metadata?: unknown;
}

export const isTextPart = (p: ChatPart): p is ChatTextPart => p.type === 'text';
export const isReasoningPart = (p: ChatPart): p is ChatReasoningPart => p.type === 'reasoning';
export const isToolPart = (p: ChatPart): p is ChatToolPart => p.type === 'dynamic-tool' || p.type.startsWith('tool-');
export const isFilePart = (p: ChatPart): p is ChatFilePart => p.type === 'file';
export const isSourcePart = (p: ChatPart): p is ChatSourcePart => p.type === 'source-url';

export const latestQuestion = (messages: ChatMessageData[]) => messages.filter((message) => message.role === 'user').at(-1);

/** A message's words, its text parts joined, as Copy takes them. */
export const messageText = (message: ChatMessageData) => message.parts.filter(isTextPart).map((part) => part.text.trim()).filter(Boolean).join('\n\n');

const PARAGRAPH_END = /\n\s*\n|\n(?=\s*(?:[-*+]|\d+[.)]|#|>|```|\|))/;
const SENTENCE_END = /(?<=[.!?:])\s/;

const withoutMarks = (markdown: string) => markdown.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`#>|]/g, '').replace(/\s+/g, ' ').trim();

export function firstSentence(message: ChatMessageData) {
  const [firstParagraph] = messageText(message).split(PARAGRAPH_END);
  return withoutMarks(firstParagraph).split(SENTENCE_END)[0];
}

const EXCERPT_WORDS = 6;

export function excerpt(message: ChatMessageData) {
  const words = messageText(message).replace(/[#*_`>[\]]/g, '').split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  return `“${words.slice(0, EXCERPT_WORDS).join(' ')}${words.length > EXCERPT_WORDS ? '…' : ''}”`;
}

const VERBS_BY_TOOL: Record<string, string> = {
  read: 'Read', edit: 'Edited', multiedit: 'Edited', write: 'Wrote', bash: 'Ran', grep: 'Searched', glob: 'Listed',
  ls: 'Listed', task: 'Delegated', todowrite: 'Planned', webfetch: 'Fetched', websearch: 'Searched the web for',
};
const SUBJECT_KEYS = ['file_path', 'notebook_path', 'path', 'command', 'pattern', 'url', 'query', 'description', 'title', 'name', 'id'];
const LONGEST_SUBJECT = 80;

export const toolName = (part: ChatToolPart) => part.toolName ?? part.type.replace(/^tool-/, '');

function nameInWords(name: string) {
  const words = name.replace(/[_-]+/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function subjectOf(input: unknown) {
  if (!input || typeof input !== 'object') return undefined;
  const values = SUBJECT_KEYS.map((key) => (input as Record<string, unknown>)[key]);
  const subject = values.find((value): value is string => typeof value === 'string' && value.trim() !== '')?.split('\n')[0];
  return subject && subject.length > LONGEST_SUBJECT ? `${subject.slice(0, LONGEST_SUBJECT - 1)}…` : subject;
}

/** What a tool call did, in words: a verb and what it acted on, such as “Read RELEASING.md”. */
export function describeTool(part: ChatToolPart): { verb: string; subject?: string } {
  const name = toolName(part);
  return { verb: VERBS_BY_TOOL[name.toLowerCase()] ?? nameInWords(name), subject: subjectOf(part.input) };
}

export const waitsForAnswer = (message: ChatMessageData) => message.parts.find((part): part is ChatToolPart => isToolPart(part) && part.state === 'approval-requested');

export function toolQuestion(part: ChatToolPart) {
  const { verb, subject } = describeTool(part);
  return subject ? `${verb}: ${subject}` : verb;
}
