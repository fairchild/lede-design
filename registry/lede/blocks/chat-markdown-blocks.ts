type Align = 'start' | 'center' | 'end' | undefined;

/** One block of a reply: a paragraph, a heading, a list, a quote, code, a table or a rule. */
export type MarkdownBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'heading'; depth: number; text: string }
  | { kind: 'list'; ordered: boolean; start: number; items: string[][] }
  | { kind: 'quote'; text: string }
  | { kind: 'code'; lang: string; text: string; open: boolean }
  | { kind: 'table'; head: string[]; align: Align[]; rows: string[][] }
  | { kind: 'rule' };

interface Reading { block: MarkdownBlock; next: number }
type BlockReader = (lines: string[], at: number) => Reading | undefined;

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([\w+#.-]*)(.*)$/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const RULE = /^ {0,3}([-*_])(\s*\1){2,}\s*$/;
const QUOTE = /^ {0,3}>\s?/;
const LIST_ITEM = /^( {0,3})([-*+]|\d{1,9}[.)])\s+(.*)$/;
const TABLE_DIVIDER = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

function endOfRun(lines: string[], from: number, belongs: (line: string) => boolean) {
  const length = lines.slice(from).findIndex((line) => !belongs(line));
  return length === -1 ? lines.length : from + length;
}

function fenceAt(line: string) {
  const fence = FENCE.exec(line);
  const isInlineCode = fence?.[1].startsWith('`') && fence[3].includes('`');
  return isInlineCode ? undefined : fence ?? undefined;
}

const readCode: BlockReader = (lines, at) => {
  const fence = fenceAt(lines[at]);
  if (!fence) return undefined;
  const [, marker, lang] = fence;
  const closes = (line: string) => line.trim().length >= marker.length && line.trim().replaceAll(marker[0], '') === '';
  const end = endOfRun(lines, at + 1, (line) => !closes(line));
  return { block: { kind: 'code', lang, text: lines.slice(at + 1, end).join('\n'), open: end === lines.length }, next: end + 1 };
};

const readHeading: BlockReader = (lines, at) => {
  const heading = HEADING.exec(lines[at]);
  return heading ? { block: { kind: 'heading', depth: heading[1].length, text: heading[2] }, next: at + 1 } : undefined;
};

const readRule: BlockReader = (lines, at) => (RULE.test(lines[at]) ? { block: { kind: 'rule' }, next: at + 1 } : undefined);

const readQuote: BlockReader = (lines, at) => {
  if (!QUOTE.test(lines[at])) return undefined;
  const end = endOfRun(lines, at, (line) => QUOTE.test(line));
  return { block: { kind: 'quote', text: lines.slice(at, end).map((line) => line.replace(QUOTE, '')).join('\n') }, next: end };
};

const cellsOf = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
export const isTableRow = (line: string) => line.includes('|');
export const isTableDivider = (line = '') => TABLE_DIVIDER.test(line);

function alignOf(divider: string): Align {
  const [isStart, isEnd] = [divider.startsWith(':'), divider.endsWith(':')];
  if (isStart && isEnd) return 'center';
  if (isEnd) return 'end';
  return isStart ? 'start' : undefined;
}

const readTable: BlockReader = (lines, at) => {
  if (!isTableRow(lines[at]) || !isTableDivider(lines[at + 1])) return undefined;
  const end = endOfRun(lines, at + 2, isTableRow);
  return { block: { kind: 'table', head: cellsOf(lines[at]), align: cellsOf(lines[at + 1]).map(alignOf), rows: lines.slice(at + 2, end).map(cellsOf) }, next: end };
};

const indentOf = (line: string) => line.length - line.trimStart().length;
const isNumbered = (marker: string) => /\d/.test(marker);

const readList: BlockReader = (lines, at) => {
  const first = LIST_ITEM.exec(lines[at]);
  if (!first) return undefined;
  const [, indent, marker, text] = first;
  const deepestSibling = indent.length + 1;
  const items = [[text]];
  let next = at + 1;
  for (; next < lines.length; next++) {
    const line = lines[next];
    const item = LIST_ITEM.exec(line);
    const isSibling = item && item[1].length <= deepestSibling && isNumbered(item[2]) === isNumbered(marker);
    const isContinuation = line.trim() !== '' && indentOf(line) > deepestSibling;
    if (isSibling) items.push([item[3]]);
    else if (isContinuation) items.at(-1)!.push(line.trim());
    else break;
  }
  return { block: { kind: 'list', ordered: isNumbered(marker), start: isNumbered(marker) ? parseInt(marker, 10) : 1, items }, next };
};

const READERS: BlockReader[] = [readCode, readHeading, readRule, readQuote, readTable, readList];

function readSpecialBlock(lines: string[], at: number) {
  for (const read of READERS) {
    const reading = read(lines, at);
    if (reading) return reading;
  }
  return undefined;
}

function readParagraph(lines: string[], at: number): Reading {
  let next = at + 1;
  while (next < lines.length && lines[next].trim() && !readSpecialBlock(lines, next)) next++;
  return { block: { kind: 'paragraph', text: lines.slice(at, next).join('\n') }, next };
}

interface PlacedBlock { block: MarkdownBlock; at: number }

function readBlocks(lines: string[]): PlacedBlock[] {
  const placed: PlacedBlock[] = [];
  let at = 0;
  while (at < lines.length) {
    if (!lines[at].trim()) {
      at++;
      continue;
    }
    const { block, next } = readSpecialBlock(lines, at) ?? readParagraph(lines, at);
    placed.push({ block, at });
    at = next;
  }
  return placed;
}

const linesOf = (source: string) => source.replace(/\r\n?/g, '\n').split('\n');

/**
 * Reads Markdown as a model writes it, line by line, into blocks. It reads text that is still arriving: an open code
 * fence runs to the end, and a table or list that has only begun shows what it has so far.
 */
export const parseMarkdown = (source: string): MarkdownBlock[] => readBlocks(linesOf(source)).map(({ block }) => block);

const MARK = /`+|\*\*|__|~~|[*_~]/g;
const LINE_START = /^[ \t]*(?:[-*+]|\d{1,9}[.)]?|#{1,6})[ \t]*$/;
const LINK_START = /\[([^\]]*)(?:\]|\]\([^)]*)?$/;
const DIVIDER_START = /^[\s|:-]*$/;

const isCodeMark = (mark = '') => mark.startsWith('`');

function canOpen(mark: string, before: string, after: string) {
  if (mark === '~' || /\s/.test(after)) return false;
  return mark.length > 1 || isCodeMark(mark) || /\W/.test(before);
}

function readMarks(line: string) {
  const open: string[] = [];
  let end = line.length;
  for (const { 0: mark, index } of line.matchAll(MARK)) {
    const [before = ' ', after = ' '] = [line[index - 1], line[index + mark.length]];
    const isInsideCode = isCodeMark(open.at(-1));
    const closes = isInsideCode ? open.at(-1) === mark : open.includes(mark) && !/\s/.test(before);
    const opens = !isInsideCode && canOpen(mark, before, after);
    const isLast = index + mark.length === line.length;
    if (closes) open.length = open.indexOf(mark);
    else if (opens) open.push(mark);
    else if (isLast) end = index;
  }
  return { open, settled: line.slice(0, end) };
}

function finishLine(line: string) {
  if (LINE_START.test(line)) return '';
  const isInsideCode = readMarks(line).open.some(isCodeMark);
  const { open, settled } = readMarks(isInsideCode ? line : line.replace(LINK_START, '$1'));
  return open.length ? settled.trimEnd() + open.reverse().join('') : settled;
}

const startsTable = (line = '') => line.trimStart().startsWith('|');

function linesHeldForTable(paragraph: string[]) {
  const [previous, last] = [paragraph.at(-2), paragraph.at(-1)!];
  if (startsTable(previous) && DIVIDER_START.test(last)) return 2;
  return startsTable(last) && !startsTable(previous) ? 1 : 0;
}

/** Markdown that is still arriving, with the marks its last line has open closed, and what can’t be drawn yet held back. */
export function finishMarkdown(source: string) {
  const lines = linesOf(source);
  const last = readBlocks(lines).at(-1);
  if (!last || last.block.kind === 'code') return source;
  const heldForTable = last.block.kind === 'paragraph' ? linesHeldForTable(lines.slice(last.at)) : 0;
  if (heldForTable) return lines.slice(0, -heldForTable).join('\n');
  return [...lines.slice(0, -1), finishLine(lines.at(-1)!)].join('\n');
}
