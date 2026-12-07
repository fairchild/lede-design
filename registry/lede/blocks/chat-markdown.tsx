import * as React from 'react';
import { CodeBlock } from '../code-block';
import { cn } from '../cn';

/** One block of a reply: a paragraph, a heading, a list, a quote, code, a table or a rule. */
export type MarkdownBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'heading'; depth: number; text: string }
  | { kind: 'list'; ordered: boolean; start: number; items: string[][] }
  | { kind: 'quote'; text: string }
  | { kind: 'code'; lang: string; text: string; open: boolean }
  | { kind: 'table'; head: string[]; align: Array<'start' | 'center' | 'end' | undefined>; rows: string[][] }
  | { kind: 'rule' };

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([\w+#.-]*)/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const BULLET = /^( {0,3})([-*+]|\d{1,9}[.)])\s+(.*)$/;
const RULE = /^ {0,3}([-*_])(\s*\1){2,}\s*$/;
const TABLE_DIVIDER = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;

const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

/**
 * Reads Markdown as a model writes it, line by line, into blocks. It reads text that is still arriving: an open code
 * fence runs to the end, and a table or list that has only begun shows what it has so far.
 */
export function parseMarkdown(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const fence = FENCE.exec(line);
    if (fence) {
      const marker = fence[1];
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trimStart().startsWith(marker)) body.push(lines[i++]);
      const open = i >= lines.length;
      i++;
      blocks.push({ kind: 'code', lang: fence[2], text: body.join('\n'), open });
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) { blocks.push({ kind: 'heading', depth: heading[1].length, text: heading[2] }); i++; continue; }
    if (RULE.test(line)) { blocks.push({ kind: 'rule' }); i++; continue; }
    if (/^ {0,3}>/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && /^ {0,3}>/.test(lines[i])) body.push(lines[i++].replace(/^ {0,3}>\s?/, ''));
      blocks.push({ kind: 'quote', text: body.join('\n') });
      continue;
    }
    if (line.includes('|') && i + 1 < lines.length && TABLE_DIVIDER.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      const head = cells(line);
      const align = cells(lines[i + 1]).map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'end' : c.startsWith(':') ? 'start' : undefined));
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(cells(lines[i++]));
      blocks.push({ kind: 'table', head, align, rows });
      continue;
    }
    const bullet = BULLET.exec(line);
    if (bullet) {
      const ordered = /\d/.test(bullet[2]);
      const items: string[][] = [];
      let start = ordered ? parseInt(bullet[2], 10) : 1;
      while (i < lines.length) {
        const item = BULLET.exec(lines[i]);
        if (item && item[1].length < 2 && /\d/.test(item[2]) === ordered) { items.push([item[3]]); i++; continue; }
        // A line indented under an item, or a nested item, continues it.
        if (items.length && lines[i].trim() && /^\s{2,}/.test(lines[i])) { items[items.length - 1].push(lines[i].trim()); i++; continue; }
        break;
      }
      if (!items.length) { start = 1; }
      blocks.push({ kind: 'list', ordered, start, items });
      continue;
    }
    const body: string[] = [];
    while (i < lines.length && lines[i].trim() && !FENCE.test(lines[i]) && !HEADING.test(lines[i]) && !BULLET.test(lines[i]) && !/^ {0,3}>/.test(lines[i]) && !RULE.test(lines[i])) body.push(lines[i++]);
    blocks.push({ kind: 'paragraph', text: body.join('\n') });
  }
  return blocks;
}

const SAFE_URL = /^(https?:|mailto:|\/|#)/i;

/** Inline Markdown: code, bold, italics, strikethrough, links and bare URLs. Anything else stays as written. */
export function renderInline(text: string, keyPrefix = 'i'): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const pattern = /(`+)([\s\S]*?[^`])\1(?!`)|\*\*([^*]+?)\*\*|__([^_]+?)__|(?<![\w*])\*(?!\s)([^*]+?)\*(?![\w*])|(?<![\w_])_(?!\s)([^_]+?)_(?![\w_])|~~([^~]+?)~~|\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;
  let last = 0;
  let n = 0;
  for (let m = pattern.exec(text); m; m = pattern.exec(text)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyPrefix}-${n++}`;
    if (m[2] !== undefined) out.push(<code key={key}>{m[2].trim() ? m[2].replace(/^ (.*) $/, '$1') : m[2]}</code>);
    else if (m[3] ?? m[4]) out.push(<strong key={key}>{renderInline(m[3] ?? m[4], key)}</strong>);
    else if (m[5] ?? m[6]) out.push(<em key={key}>{renderInline(m[5] ?? m[6], key)}</em>);
    else if (m[7]) out.push(<del key={key}>{renderInline(m[7], key)}</del>);
    else if (m[8]) out.push(SAFE_URL.test(m[9]) ? <a key={key} href={m[9]}>{renderInline(m[8], key)}</a> : <React.Fragment key={key}>{renderInline(m[8], key)}</React.Fragment>);
    else if (m[10]) out.push(<a key={key} href={m[10]}>{m[10]}</a>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Inline Markdown with its line breaks kept, as a reply's paragraph or a list item's lines. */
function lines(text: string, key: string) {
  return text.split('\n').flatMap((line, i) => (i ? [<br key={`${key}-br${i}`} />, ...renderInline(line, `${key}-${i}`)] : renderInline(line, `${key}-${i}`)));
}

/** A table's frame, which scrolls sideways when the table is wider than the reply and then takes focus to scroll by key. */
function TableScroll({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [wide, setWide] = React.useState(false);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setWide(el.scrollWidth > el.clientWidth + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="ld-chat-md-table" {...(wide ? { tabIndex: 0, role: 'region', 'aria-label': 'Table, scrolls sideways' } : {})}>
      {children}
    </div>
  );
}

export interface ChatMarkdownProps {
  /** The Markdown, whole or still arriving. */
  children: string;
  /** Level a `#` heading in the text becomes. Deeper ones step down from it, up to 6. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  className?: string;
}

/**
 * Markdown as a model writes it: paragraphs, headings, lists, quotes, tables, rules and code, which shows in a
 * CodeBlock. Links keep only web, mail and same-site addresses, and raw HTML shows as text.
 */
export function ChatMarkdown({ children, headingLevel = 3, className }: ChatMarkdownProps) {
  const blocks = React.useMemo(() => parseMarkdown(children), [children]);
  return (
    <div className={cn('ld-chat-md', className)}>
      {blocks.map((block, i) => {
        const key = `b${i}`;
        switch (block.kind) {
          case 'paragraph': return <p key={key}>{lines(block.text, key)}</p>;
          case 'heading': {
            const H = `h${Math.min(6, headingLevel + block.depth - 1)}` as 'h3';
            return <H key={key} className="ld-chat-md-heading">{renderInline(block.text, key)}</H>;
          }
          case 'quote': return <blockquote key={key}><ChatMarkdown headingLevel={headingLevel}>{block.text}</ChatMarkdown></blockquote>;
          case 'rule': return <hr key={key} />;
          case 'code': return <CodeBlock key={key} title={block.lang || undefined} label={block.lang ? undefined : 'Code'} follow={block.open}>{block.text}</CodeBlock>;
          case 'list': {
            const L = block.ordered ? 'ol' : 'ul';
            return (
              <L key={key} start={block.ordered && block.start !== 1 ? block.start : undefined}>
                {block.items.map((item, j) => <li key={j}>{lines(item.join('\n'), `${key}-${j}`)}</li>)}
              </L>
            );
          }
          case 'table': return (
            <TableScroll key={key}>
              <table>
                <thead><tr>{block.head.map((c, j) => <th key={j} scope="col" style={{ textAlign: block.align[j] }}>{renderInline(c, `${key}-h${j}`)}</th>)}</tr></thead>
                <tbody>{block.rows.map((row, r) => <tr key={r}>{block.head.map((_, j) => <td key={j} style={{ textAlign: block.align[j] }}>{renderInline(row[j] ?? '', `${key}-${r}-${j}`)}</td>)}</tr>)}</tbody>
              </table>
            </TableScroll>
          );
        }
      })}
    </div>
  );
}
