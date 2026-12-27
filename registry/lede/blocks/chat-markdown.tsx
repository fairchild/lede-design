'use client';

import * as React from 'react';
import { CodeBlock } from '../code-block';
import { cn } from '../cn';
import { finishMarkdown, parseMarkdown, type MarkdownBlock } from './chat-markdown-blocks';

export { parseMarkdown, type MarkdownBlock } from './chat-markdown-blocks';

const SAFE_URL = /^(https?:|mailto:|\/|#)/i;

type Marks = Record<string, string | undefined>;
interface InlineRule { name: string; pattern: RegExp; draw: (text: string, key: string, marks: Marks) => React.ReactNode }

const INLINE_RULES: InlineRule[] = [
  { name: 'code', pattern: /(?<ticks>`+)(?<code>[\s\S]*?[^`])\k<ticks>(?!`)/, draw: (text, key) => <code key={key}>{text.replace(/^ (.*\S.*) $/, '$1')}</code> },
  { name: 'bold', pattern: /\*\*(?<bold>[^*]+?)\*\*/, draw: (text, key) => <strong key={key}>{renderInline(text, key)}</strong> },
  { name: 'boldLine', pattern: /__(?<boldLine>[^_]+?)__/, draw: (text, key) => <strong key={key}>{renderInline(text, key)}</strong> },
  { name: 'italic', pattern: /(?<![\w*])\*(?!\s)(?<italic>[^*]+?)\*(?![\w*])/, draw: (text, key) => <em key={key}>{renderInline(text, key)}</em> },
  { name: 'italicLine', pattern: /(?<![\w_])_(?!\s)(?<italicLine>[^_]+?)_(?![\w_])/, draw: (text, key) => <em key={key}>{renderInline(text, key)}</em> },
  { name: 'struck', pattern: /~~(?<struck>[^~]+?)~~/, draw: (text, key) => <del key={key}>{renderInline(text, key)}</del> },
  { name: 'link', pattern: /\[(?<link>[^\]]+)\]\((?<address>[^)\s]+)(?:\s+"[^"]*")?\)/, draw: drawLink },
  { name: 'url', pattern: /(?<url>https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/, draw: (text, key) => <a key={key} href={text}>{text}</a> },
];
const INLINE = new RegExp(INLINE_RULES.map((rule) => rule.pattern.source).join('|'), 'g');

function drawLink(text: string, key: string, { address = '' }: Marks) {
  const words = renderInline(text, key);
  return SAFE_URL.test(address) ? <a key={key} href={address}>{words}</a> : <React.Fragment key={key}>{words}</React.Fragment>;
}

/** Inline Markdown: code, bold, italics, strikethrough, links and bare URLs. Anything else stays as written. */
export function renderInline(text: string, keyPrefix = 'i'): React.ReactNode[] {
  const drawn: React.ReactNode[] = [];
  let end = 0;
  for (const found of text.matchAll(INLINE)) {
    const marks = found.groups!;
    const rule = INLINE_RULES.find(({ name }) => marks[name] !== undefined)!;
    drawn.push(text.slice(end, found.index), rule.draw(marks[rule.name], `${keyPrefix}-${found.index}`, marks));
    end = found.index + found[0].length;
  }
  return [...drawn, text.slice(end)].filter((piece) => piece !== '');
}

const renderLines = (text: string, key: string) =>
  text.split('\n').map((line, index) => <React.Fragment key={index}>{index ? <br /> : null}{renderInline(line, `${key}-${index}`)}</React.Fragment>);

function TableScroll({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [isWide, setIsWide] = React.useState(false);
  React.useLayoutEffect(() => {
    const frame = ref.current!;
    const check = () => setIsWide(frame.scrollWidth > frame.clientWidth + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="ld-chat-md-table" {...(isWide ? { tabIndex: 0, role: 'region', 'aria-label': 'Table, scrolls sideways' } : {})}>
      {children}
    </div>
  );
}

type BlockOf<Kind> = Extract<MarkdownBlock, { kind: Kind }>;

function MarkdownTable({ block, name }: { block: BlockOf<'table'>; name: string }) {
  return (
    <TableScroll>
      <table>
        <thead><tr>{block.head.map((cell, column) => <th key={column} scope="col" style={{ textAlign: block.align[column] }}>{renderInline(cell, `${name}-h${column}`)}</th>)}</tr></thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {block.head.map((_, column) => <td key={column} style={{ textAlign: block.align[column] }}>{renderInline(row[column] ?? '', `${name}-${rowIndex}-${column}`)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}

function MarkdownList({ block, name }: { block: BlockOf<'list'>; name: string }) {
  const List = block.ordered ? 'ol' : 'ul';
  const start = block.ordered && block.start !== 1 ? block.start : undefined;
  return <List start={start}>{block.items.map((item, index) => <li key={index}>{renderLines(item.join('\n'), `${name}-${index}`)}</li>)}</List>;
}

function MarkdownCode({ block }: { block: BlockOf<'code'> }) {
  return <CodeBlock title={block.lang || undefined} label={block.lang ? undefined : 'Code'} follow={block.open} copy={!block.open}>{block.text}</CodeBlock>;
}

function MarkdownBlockView({ block, name, headingLevel }: { block: MarkdownBlock; name: string; headingLevel: ChatMarkdownProps['headingLevel'] & number }) {
  switch (block.kind) {
    case 'heading': {
      const Heading = `h${Math.min(6, headingLevel + block.depth - 1)}` as 'h3';
      return <Heading className="ld-chat-md-heading">{renderInline(block.text, name)}</Heading>;
    }
    case 'paragraph': return <p>{renderLines(block.text, name)}</p>;
    case 'quote': return <blockquote><ChatMarkdown headingLevel={headingLevel}>{block.text}</ChatMarkdown></blockquote>;
    case 'rule': return <hr />;
    case 'code': return <MarkdownCode block={block} />;
    case 'list': return <MarkdownList block={block} name={name} />;
    case 'table': return <MarkdownTable block={block} name={name} />;
  }
}

export interface ChatMarkdownProps {
  /** The Markdown, whole or still arriving. */
  children: string;
  /** Level a `#` heading in the text becomes. Deeper ones step down from it, up to 6. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Whether the text is still arriving. Marks it hasn't closed yet, such as bold, then don't show as typed. */
  streaming?: boolean;
  className?: string;
}

/**
 * Markdown as a model writes it: paragraphs, headings, lists, quotes, tables, rules and code, which shows in a
 * CodeBlock. Links keep only web, mail and same-site addresses, and raw HTML shows as text.
 */
export function ChatMarkdown({ children, headingLevel = 3, streaming = false, className }: ChatMarkdownProps) {
  const blocks = React.useMemo(() => parseMarkdown(streaming ? finishMarkdown(children) : children), [children, streaming]);
  return (
    <div className={cn('ld-chat-md', className)}>
      {blocks.map((block, index) => <MarkdownBlockView key={index} block={block} name={`b${index}`} headingLevel={headingLevel} />)}
    </div>
  );
}
