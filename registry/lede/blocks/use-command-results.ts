'use client';

import * as React from 'react';
import { fuseRanks, rankItems, type Searchable, type TextRange } from './search-rank';

/** Something to find: a place to go, with `href`, or a command to run, with `onSelect`. */
export interface CommandItem extends Searchable {
  /** Names the item in every list. An item in `items` and in what `search` returns with one id shows once. */
  id: string;
  /** Where it goes: the row is a real link, so it opens in a new tab too. */
  href?: string;
  /** What it does. It runs after the palette starts to close. With `href`, it runs as the link is followed. */
  onSelect?: () => void;
  /** A 20px glyph before the title, hidden from assistive tech. */
  icon?: React.ReactNode;
  /** Shows before anything is typed. When no item sets it, all of `items` do. */
  suggested?: boolean;
}

export interface CommandSource {
  /** What’s searched at once, as each letter is typed: pages, records already loaded and commands. */
  items: readonly CommandItem[];
  /**
   * A second search, such as one on your server that goes by meaning. It gets the query after a pause in typing and a
   * signal that aborts when the query changes, and returns its items best first. They’re blended into the matches from
   * `items` by rank, and the highlighted result stays where it is.
   */
  search?: (query: string, options: { signal: AbortSignal }) => Promise<readonly CommandItem[]>;
  /** How long typing pauses before `search` runs, in ms. Default 150. */
  searchDelay?: number;
  /** The most results shown for a query. Default 20. */
  limit?: number;
  /** What to offer when nothing matches, such as a page to browse or a way to ask. */
  fallback?: readonly CommandItem[];
}

export type CommandRow = CommandItem & { ranges: TextRange[] };
export interface CommandGroup { label?: string; items: CommandRow[] }
interface HighlightedPlace { id: string; index: number }
interface SecondAnswer { query: string; items: readonly CommandItem[]; failed: boolean; highlighted: HighlightedPlace | null }

function useSecondSearch(query: string, { search, searchDelay = 150 }: CommandSource) {
  const [answer, setAnswer] = React.useState<SecondAnswer | null>(null);
  const highlight = React.useRef<HighlightedPlace | null>(null);
  const latestSearch = React.useRef(search);
  React.useLayoutEffect(() => { latestSearch.current = search; });
  const isWanted = search !== undefined && query !== '';

  React.useEffect(() => {
    if (!isWanted) return undefined;
    const abort = new AbortController();
    const settle = (items: readonly CommandItem[], failed: boolean) => {
      if (!abort.signal.aborted) setAnswer({ query, items, failed, highlighted: highlight.current });
    };
    const timer = setTimeout(async () => {
      try {
        settle(await latestSearch.current!(query, { signal: abort.signal }), false);
      } catch {
        settle([], true);
      }
    }, searchDelay);
    return () => {
      clearTimeout(timer);
      abort.abort();
      setAnswer(null);
    };
  }, [query, isWanted, searchDelay]);

  const current = answer?.query === query ? answer : null;
  return { answer: current, searching: isWanted && !current, highlight };
}

function groupByKind(items: readonly CommandItem[]): CommandGroup[] {
  const labels = [...new Set(items.map((item) => item.group))];
  return labels.map((label) => ({
    label,
    items: items.filter((item) => item.group === label).map((item) => ({ ...item, ranges: [] })),
  }));
}

function suggestedGroups(items: readonly CommandItem[]): CommandGroup[] {
  const suggested = items.filter((item) => item.suggested);
  return groupByKind(suggested.length ? suggested : items);
}

function keepInPlace(ids: string[], highlighted: HighlightedPlace | null): string[] {
  if (!highlighted || !ids.includes(highlighted.id)) return ids;
  const others = ids.filter((id) => id !== highlighted.id);
  return [...others.slice(0, highlighted.index), highlighted.id, ...others.slice(highlighted.index)];
}

function blendedRows(items: readonly CommandItem[], query: string, answer: SecondAnswer | null, searching: boolean): CommandRow[] {
  const found = answer?.items ?? [];
  const matches = rankItems(items, query, { everyWord: searching || found.length > 0 });
  const rows = new Map<string, CommandRow>(found.map((item) => [item.id, { ...item, ranges: rankItems([item], query)[0]?.ranges ?? [] }]));
  for (const own of items) if (rows.has(own.id)) rows.set(own.id, { ...own, ranges: rows.get(own.id)!.ranges });
  for (const { item, ranges } of matches) rows.set(item.id, { ...item, ranges });
  const order = fuseRanks([matches.map(({ item }) => item.id), found.map(({ id }) => id)]);
  return keepInPlace(order, answer?.highlighted ?? null).map((id) => rows.get(id)!);
}

export function useCommandResults(source: CommandSource, typed: string) {
  const { items, limit = 20, fallback } = source;
  const query = typed.trim();
  const { answer, searching, highlight } = useSecondSearch(query, source);
  const rows = React.useMemo(() => (query ? blendedRows(items, query, answer, searching).slice(0, limit) : []), [items, query, answer, searching, limit]);
  const groups = React.useMemo(() => {
    if (!query) return suggestedGroups(items);
    if (rows.length) return [{ items: rows }];
    return searching ? [] : groupByKind(fallback ?? []);
  }, [items, query, rows, searching, fallback]);
  return { query, groups, count: rows.length, searching, failed: answer?.failed ?? false, highlight };
}
export type CommandResults = ReturnType<typeof useCommandResults>;
