'use client';

import * as React from 'react';
import { Autocomplete } from '@base-ui/react/autocomplete';
import { useLinkComponent } from '../link';
import type { TextRange } from './search-rank';
import type { CommandGroup, CommandItem, CommandResults, CommandRow, CommandSource } from './use-command-results';

/** The words the palette and the field say themselves. Override any of them through `labels`; the rest stay English. */
export interface CommandLabels {
  /** How many results there are, shown under them and announced. */
  results: (count: number) => string;
  /** Nothing matched. */
  empty: (query: string) => string;
  /** `search` hasn’t answered yet. */
  searching: string;
  /** `search` failed, so only `items` were searched. */
  failed: string;
  /** The button that empties the field, given the field’s label. */
  clear: (label: string) => string;
  /** The button that closes the palette. */
  close: string;
  /** What the keys do, shown under the palette’s results on a device with a mouse. */
  keys: { move: string; open: string };
}

export const commandLabels: CommandLabels = {
  results: (count) => (count === 1 ? '1 result' : `${count} results`),
  empty: (query) => `No results for “${query}”`,
  searching: 'Searching…',
  failed: 'Part of the search failed, so some results may be missing.',
  clear: (label) => `Clear ${label}`,
  close: 'Close',
  keys: { move: 'Move', open: 'Open' },
};

export interface CommandSearchProps extends CommandSource {
  /** Names the field, such as “Search messages”, and the palette it opens in. */
  label: string;
  /** Text shown while the field is empty. Default the `label`. */
  placeholder?: string;
  /** Words to use in place of the English defaults in `commandLabels`. */
  labels?: Partial<CommandLabels>;
  className?: string;
}

const ANNOUNCEMENT_DELAY = 400;

export function comboboxProps(results: CommandResults, query: string, setQuery: (query: string) => void) {
  return {
    items: results.groups,
    mode: 'none' as const,
    value: query,
    keepHighlight: true,
    itemToStringValue: (row: CommandRow) => row.title,
    onValueChange: (next: string, details: { reason: string; cancel: () => void }) => {
      if (details.reason === 'item-press') details.cancel();
      else setQuery(next);
    },
    onItemHighlighted: (row: CommandRow | undefined, { index }: { index: number }) => {
      results.highlight.current = row ? { id: row.id, index } : null;
    },
  };
}

export function clearAsTyping(input: HTMLInputElement | null) {
  if (!input?.value) return;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '');
  input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }));
}

export function followsInPlace(item: CommandItem, click: React.MouseEvent) {
  const opensElsewhere = click.metaKey || click.ctrlKey || click.shiftKey || click.altKey || click.button !== 0;
  return !item.href || !opensElsewhere;
}

export const SearchGlyph = () => (
  <svg className="ld-search-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth={1.75} />
    <path d="m11 11 3.5 3.5" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" />
  </svg>
);

function MarkedTitle({ title, ranges }: { title: string; ranges: TextRange[] }) {
  const pieces = ranges.map(([start, end], i) => (
    <React.Fragment key={start}>
      {title.slice(ranges[i - 1]?.[1] ?? 0, start)}
      <mark className="ld-cmd-mark">{title.slice(start, end)}</mark>
    </React.Fragment>
  ));
  return <span className="ld-cmd-title">{pieces}{title.slice(ranges.at(-1)?.[1] ?? 0)}</span>;
}

type Choose = (item: CommandItem, click: React.MouseEvent) => void;

function ResultRow({ row, showKind, onChoose }: { row: CommandRow; showKind: boolean; onChoose: Choose }) {
  const Link = useLinkComponent();
  return (
    <Autocomplete.Item
      value={row}
      className="ld-cmd-item"
      render={row.href ? <Link href={row.href} tabIndex={-1} /> : undefined}
      onClick={(click) => onChoose(row, click)}
    >
      {row.icon ? <span className="ld-cmd-icon" aria-hidden="true">{row.icon}</span> : null}
      <span className="ld-cmd-text">
        <MarkedTitle title={row.title} ranges={row.ranges} />
        {row.description ? <span className="ld-cmd-description">{row.description}</span> : null}
      </span>
      {showKind && row.group ? <span className="ld-cmd-kind">{row.group}</span> : null}
    </Autocomplete.Item>
  );
}

function ResultGroup({ group, onChoose }: { group: CommandGroup; onChoose: Choose }) {
  return (
    <Autocomplete.Group items={group.items} className="ld-cmd-group">
      {group.label ? <Autocomplete.GroupLabel className="ld-cmd-group-label">{group.label}</Autocomplete.GroupLabel> : null}
      {group.items.map((row) => <ResultRow key={row.id} row={row} showKind={!group.label} onChoose={onChoose} />)}
    </Autocomplete.Group>
  );
}

export function CommandResultList({ results, label, onChoose }: { results: CommandResults; label: string; onChoose: Choose }) {
  return (
    <Autocomplete.List className="ld-cmd-list" aria-label={label}>
      {results.groups.map((group) => <ResultGroup key={group.label ?? ''} group={group} onChoose={onChoose} />)}
    </Autocomplete.List>
  );
}

function statusText({ query, searching, failed, count }: CommandResults, labels: CommandLabels) {
  if (!query) return '';
  if (searching) return labels.searching;
  if (failed) return labels.failed;
  return count ? labels.results(count) : labels.empty(query);
}

export function CommandStatus({ results, labels }: { results: CommandResults; labels: CommandLabels }) {
  const text = statusText(results, labels);
  const settledText = results.searching ? '' : text;
  const [announced, setAnnounced] = React.useState('');
  React.useEffect(() => {
    const timer = setTimeout(() => setAnnounced(settledText), ANNOUNCEMENT_DELAY);
    return () => clearTimeout(timer);
  }, [settledText]);
  return (
    <>
      <span className="ld-cmd-status" aria-hidden="true">{text}</span>
      <span role="status" className="ld-sr-only">{announced}</span>
    </>
  );
}
