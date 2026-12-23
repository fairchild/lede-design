'use client';

import * as React from 'react';
import { Menu } from '@base-ui/react/menu';
import { announce } from '@react-aria/live-announcer';
import { Button } from '../button';
import { SearchField } from '../search-field';
import { cn, withLabels } from '../cn';
import { ThemeScope } from '../theme-provider';
import { formatCount, type Noun } from './selection-bar';
import type { TableFilter, Total } from './use-data-table';

export interface FilterOption { value: string; label: string }
export interface Filter {
  /** Its key in `value`, which holds the list of chosen options. */
  id: string;
  /** What it narrows by, such as “Status”. */
  label: string;
  /** A row matches when it has any of the chosen ones. A string is its own value and label. */
  options: Array<FilterOption | string>;
}

/** FilterBar's own words. Override any of them through `labels`; the rest stay English. */
export interface FilterBarLabels {
  /** A filter's button once something is chosen. `chosen` holds the chosen options' labels. */
  active: (p: { label: string; chosen: string[] }) => string;
  clear: string;
  /** Read to assistive tech once a new filter's rows are in. `counted` is the count with its noun. */
  found: (p: { counted: string; count: number }) => string;
}

export const filterBarLabels: FilterBarLabels = {
  active: ({ label, chosen }) => `${label}: ${chosen.length === 1 ? chosen[0] : chosen.length}`,
  clear: 'Clear filters',
  found: ({ counted }) => `${counted} found`,
};

export interface FilterBarProps {
  /** Names the group, such as “Filter work items”. */
  label: string;
  /** What's chosen, as DataTable's `view.filter` holds it. Keys that aren't this bar's stay as they are. */
  value: TableFilter | undefined;
  /** Runs with the whole new filter, or `undefined` once nothing is left in it. */
  onValueChange: (filter: TableFilter | undefined) => void;
  /** A search field, whose text goes under its `id`. It reports once typing stops. */
  search?: { id: string; label: string };
  filters?: Filter[];
  /** How many rows match, for assistive tech. Leave it `undefined` while a new filter's rows are on their way. */
  total?: Total;
  /** What a row is, singular and plural, for the count. */
  noun: Noun;
  /** A BCP 47 tag, such as `'en-US'`, for the count. Default: the browser's locale. */
  locale?: string;
  /** Words to use in place of the English defaults in `filterBarLabels`. */
  labels?: Partial<FilterBarLabels>;
  className?: string;
}

const SEARCH_DELAY = 250;
const textIn = (value: TableFilter | undefined, id: string) => (typeof value?.[id] === 'string' ? value[id] : '');
const listIn = (value: TableFilter | undefined, id: string) => (Array.isArray(value?.[id]) ? (value[id] as readonly unknown[]).map(String) : []);

/** `filter` with `changes` made to it. An empty text or list takes its key away, and an empty filter is `undefined`. */
function withChanges(filter: TableFilter | undefined, changes: TableFilter): TableFilter | undefined {
  const kept = Object.entries({ ...filter, ...changes }).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length));
  return kept.length ? Object.fromEntries(kept) : undefined;
}

/**
 * The rows a filter keeps, for a table that has them all. `read` gives a row's text for each key: a search matches any
 * part of it, whatever the case, and a list matches it whole. A key `read` leaves out filters nothing.
 */
export function filterRows<Row>(rows: readonly Row[], filter: TableFilter | undefined, read: Record<string, (row: Row) => string>): readonly Row[] {
  const tests = Object.keys(read).flatMap((id): Array<(row: Row) => boolean> => {
    const text = textIn(filter, id).toLocaleLowerCase();
    const list = listIn(filter, id);
    if (text) return [(row) => read[id](row).toLocaleLowerCase().includes(text)];
    return list.length ? [(row) => list.includes(read[id](row))] : [];
  });
  return tests.length ? rows.filter((row) => tests.every((test) => test(row))) : rows;
}

/**
 * A search field and a menu of checkboxes for each thing a table narrows by. It reads and writes DataTable's
 * `view.filter`, so the filter reaches a server with the sort and clears the selection. A filter in use says what's
 * chosen, and the number of rows found is read to assistive tech.
 */
export function FilterBar({ label, value, onValueChange, search, filters = [], total, noun, locale, labels, className }: FilterBarProps) {
  const l = withLabels(filterBarLabels, labels);
  const bar = React.useRef<HTMLDivElement>(null);
  const ids = [...(search ? [search.id] : []), ...filters.map((f) => f.id)];
  const active = ids.some((id) => textIn(value, id) || listIn(value, id).length);
  const [text, setText, settle] = useSearchText(search ? textIn(value, search.id) : '', (q) => {
    if (search) onValueChange(withChanges(value, { [search.id]: q }));
  });
  // A choice made while the search is still settling carries the text with it, so neither overwrites the other.
  const change = (changes: TableFilter) => {
    settle();
    onValueChange(withChanges(value, { ...(search ? { [search.id]: text.trim() } : {}), ...changes }));
  };
  const clear = () => {
    setText('', { report: false });
    onValueChange(withChanges(value, Object.fromEntries(ids.map((id) => [id, undefined]))));
    // The button goes with the filters it cleared, so focus goes to the bar's first control.
    bar.current?.querySelector<HTMLElement>('input, button')?.focus();
  };
  useFound(JSON.stringify(value ?? null), total, (count) => l.found({ counted: formatCount(count, noun, locale), count: typeof count === 'number' ? count : count.atLeast }));
  return (
    <div ref={bar} role="group" aria-label={label} className={cn('ld-filters', className)}>
      {search ? <SearchField label={search.label} value={text} onValueChange={(q) => setText(q)} /> : null}
      {filters.map((f) => (
        <FilterMenu key={f.id} filter={f} chosen={listIn(value, f.id)} name={l.active} onChange={(next) => change({ [f.id]: next })} />
      ))}
      {active ? <Button variant="plain" onClick={clear}>{l.clear}</Button> : null}
    </div>
  );
}

function FilterMenu({ filter, chosen, name, onChange }: { filter: Filter; chosen: string[]; name: FilterBarLabels['active']; onChange: (chosen: string[]) => void }) {
  const options = filter.options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  const picked = options.filter((o) => chosen.includes(o.value));
  return (
    <Menu.Root>
      <Menu.Trigger render={<Button variant={picked.length ? 'tinted' : 'gray'} className="ld-filter" />}>
        <span className="ld-filter-text">{picked.length ? name({ label: filter.label, chosen: picked.map((o) => o.label) }) : filter.label}</span>
        <svg className="ld-filter-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" /></svg>
      </Menu.Trigger>
      <Menu.Portal>
        <ThemeScope>
          <Menu.Positioner className="ld-menu-positioner" sideOffset={6} align="start">
            <Menu.Popup className="ld-menu ld-filter-menu">
              {options.map((o) => (
                <Menu.CheckboxItem
                  key={o.value}
                  className="ld-menu-item ld-filter-option"
                  checked={chosen.includes(o.value)}
                  onCheckedChange={(on) => onChange(options.map((x) => x.value).filter((v) => (v === o.value ? on : chosen.includes(v))))}
                >
                  <Menu.CheckboxItemIndicator className="ld-filter-check" keepMounted>
                    <svg viewBox="0 0 16 16" fill="none"><path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </Menu.CheckboxItemIndicator>
                  {o.label}
                </Menu.CheckboxItem>
              ))}
            </Menu.Popup>
          </Menu.Positioner>
        </ThemeScope>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** The search's text as typed. It's reported once typing stops, and at once when it's cleared. */
function useSearchText(applied: string, report: (text: string) => void) {
  const [text, setText] = React.useState(applied);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = React.useRef(report);
  React.useLayoutEffect(() => { latest.current = report; });
  React.useEffect(() => () => clearTimeout(timer.current), []);
  // A filter that changed elsewhere, as Back or a saved view does, replaces the text. One this field reported doesn't.
  const [seen, setSeen] = React.useState(applied);
  if (seen !== applied) {
    setSeen(applied);
    if (applied !== text.trim()) setText(applied);
  }
  const settle = () => clearTimeout(timer.current);
  const set = (next: string, options?: { report: boolean }) => {
    setText(next);
    settle();
    if (options?.report === false) return;
    if (next.trim() === '') latest.current('');
    else timer.current = setTimeout(() => latest.current(next.trim()), SEARCH_DELAY);
  };
  return [text, set, settle] as const;
}

/** Says the count once a changed filter has one. What the table held at first isn't news. */
function useFound(filter: string, total: Total | undefined, words: (total: Total) => string) {
  const said = React.useRef(filter);
  React.useEffect(() => {
    if (total === undefined || said.current === filter) return;
    said.current = filter;
    announce(words(total), 'polite', 1000);
  });
}
