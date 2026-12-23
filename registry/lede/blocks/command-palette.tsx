import * as React from 'react';
import { Autocomplete } from '@base-ui/react/autocomplete';
import { Dialog } from '@base-ui/react/dialog';
import { cn, withLabels } from '../cn';
import { useLinkComponent } from '../link';
import { ThemeScope } from '../theme-provider';
import { fuseRanks, rankItems, type Searchable } from './search-rank';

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

export interface CommandSearchProps {
  /** Names the field, such as “Search messages”, and the palette it opens in. */
  label: string;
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
  /** Text shown while the field is empty. Default the `label`. */
  placeholder?: string;
  /** Words to use in place of the English defaults in `commandLabels`. */
  labels?: Partial<CommandLabels>;
  className?: string;
}

export interface CommandPaletteProps extends CommandSearchProps {
  /** The control that opens the palette, such as a CommandButton. Leave it unset for a palette only its keys open. */
  trigger?: React.ReactElement;
  /** The letter that opens and closes the palette with ⌘ on Apple devices and Ctrl elsewhere. Default `'k'`. `false` for none. */
  shortcut?: string | false;
  /** Whether the palette is open, for a parent that controls it. */
  open?: boolean;
  /** Whether the palette is open at first. Default `false`. */
  defaultOpen?: boolean;
  /** Called with the new state when the palette opens or closes. */
  onOpenChange?: (open: boolean) => void;
}

const isApple = () => /mac|iphone|ipad|ipod/i.test(navigator.platform);

type Place = { id: string; index: number };
type Found = { query: string; items: readonly CommandItem[]; failed: boolean; held: Place | null };
type Row = CommandItem & { ranges: Array<[number, number]> };
interface Group { label: string | undefined; items: Row[] }

/** `ids` with `held` back at the index it had, so an answer that arrives late never changes what Enter opens. */
function hold(ids: string[], held: Place | null): string[] {
  if (!held || !ids.includes(held.id)) return ids;
  const rest = ids.filter((id) => id !== held.id);
  rest.splice(held.index, 0, held.id);
  return rest;
}

/** The rows for `query`: suggestions in their groups while it’s empty, then one list ranked across every kind. */
function useResults({ items, search, searchDelay = 150, limit = 20 }: CommandSearchProps, typed: string) {
  const query = typed.trim();
  const [found, setFound] = React.useState<Found | null>(null);
  const highlight = React.useRef<Place | null>(null);
  const run = React.useRef(search);
  React.useLayoutEffect(() => { run.current = search; });
  const searches = !!search;
  React.useEffect(() => {
    setFound(null);
    if (!query || !searches) return undefined;
    const abort = new AbortController();
    const answer = (next: Pick<Found, 'items' | 'failed'>) => {
      if (!abort.signal.aborted) setFound({ query, held: highlight.current, ...next });
    };
    const timer = setTimeout(async () => {
      try { answer({ items: await run.current!(query, { signal: abort.signal }), failed: false }); } catch { answer({ items: [], failed: true }); }
    }, searchDelay);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [query, searches, searchDelay]);

  // An answer to an earlier query is left out in the render that brings the new one, before the effect clears it.
  const answer = found?.query === query ? found : null;
  const groups = React.useMemo<Group[]>(() => {
    if (!query) {
      const some = items.some((it) => it.suggested);
      const by = new Map<string | undefined, Row[]>();
      for (const it of items) {
        if (some && !it.suggested) continue;
        by.set(it.group, [...(by.get(it.group) ?? []), { ...it, ranges: [] }]);
      }
      return [...by].map(([label, rows]) => ({ label, items: rows }));
    }
    const matched = rankItems(items, query);
    const rows = new Map<string, Row>();
    // The item as the app holds it wins over the search's copy, since it may carry more, such as `onSelect`.
    for (const it of answer?.items ?? []) rows.set(it.id, { ...(items.find((own) => own.id === it.id) ?? it), ranges: rankItems([it], query)[0]?.ranges ?? [] });
    for (const { item, ranges } of matched) rows.set(item.id, { ...item, ranges });
    const lists = [matched.map((m) => m.item.id)];
    if (answer) lists.push(answer.items.map((it) => it.id));
    const ids = hold(fuseRanks(lists), answer?.held ?? null).slice(0, limit);
    return ids.length ? [{ label: undefined, items: ids.map((id) => rows.get(id)!) }] : [];
  }, [items, query, answer, limit]);
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  return { query, groups, count, searching: searches && query !== '' && !answer, failed: answer?.failed ?? false, highlight };
}
type Results = ReturnType<typeof useResults>;

const Glass = () => (
  <svg className="ld-search-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth={1.75} />
    <path d="m11 11 3.5 3.5" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" />
  </svg>
);

/** The title with what matched marked, by weight and an underline. */
function Title({ text, ranges }: { text: string; ranges: Array<[number, number]> }) {
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const [start, end] of ranges) {
    parts.push(text.slice(at, start), <mark key={start} className="ld-cmd-mark">{text.slice(start, end)}</mark>);
    at = end;
  }
  return <span className="ld-cmd-title">{parts}{text.slice(at)}</span>;
}

function Rows({ results, label, onChoose }: { results: Results; label: string; onChoose: (item: CommandItem, e: React.MouseEvent) => void }) {
  const Link = useLinkComponent();
  return (
    <Autocomplete.List className="ld-cmd-list" aria-label={label}>
      {results.groups.map((group, i) => (
        <Autocomplete.Group key={group.label ?? i} items={group.items} className="ld-cmd-group">
          {group.label ? <Autocomplete.GroupLabel className="ld-cmd-group-label">{group.label}</Autocomplete.GroupLabel> : null}
          {group.items.map((row) => (
            <Autocomplete.Item
              key={row.id}
              value={row}
              className="ld-cmd-item"
              render={row.href ? <Link href={row.href} tabIndex={-1} /> : undefined}
              onClick={(e) => onChoose(row, e)}
            >
              {row.icon ? <span className="ld-cmd-icon" aria-hidden="true">{row.icon}</span> : null}
              <span className="ld-cmd-text">
                <Title text={row.title} ranges={row.ranges} />
                {row.description ? <span className="ld-cmd-description">{row.description}</span> : null}
              </span>
              {results.query && row.group ? <span className="ld-cmd-kind">{row.group}</span> : null}
            </Autocomplete.Item>
          ))}
        </Autocomplete.Group>
      ))}
    </Autocomplete.List>
  );
}

/** How the search stands, in one line that’s also announced once the results settle. */
function Status({ results, labels: l }: { results: Results; labels: CommandLabels }) {
  const { query, count, searching, failed } = results;
  const text = !query ? '' : searching ? l.searching : failed ? l.failed : count ? l.results(count) : l.empty(query);
  const [said, setSaid] = React.useState('');
  // Typing on changes the count with every letter, so it’s announced once it has held for a moment.
  React.useEffect(() => {
    const timer = setTimeout(() => setSaid(searching ? '' : text), 400);
    return () => clearTimeout(timer);
  }, [text, searching]);
  return (
    <>
      <span className="ld-cmd-status" aria-hidden="true">{text}</span>
      <span role="status" className="ld-sr-only">{said}</span>
    </>
  );
}

/** What the palette and the field share: Base UI’s combobox over the ranked rows. */
function useRoot(results: Results, query: string, setQuery: (q: string) => void) {
  return {
    items: results.groups,
    mode: 'none' as const,
    value: query,
    keepHighlight: true,
    itemToStringValue: (row: Row) => row.title,
    // A chosen row keeps the field’s text as it is: Base UI would write the row’s title into it.
    onValueChange: (next: string, details: { reason: string; cancel: () => void }) => {
      if (details.reason === 'item-press') details.cancel();
      else setQuery(next);
    },
    onItemHighlighted: (row: Row | undefined, { index }: { index: number }) => {
      results.highlight.current = row ? { id: row.id, index } : null;
    },
  };
}
/** Empties the field as a person's own edit would, so the highlight goes back to the first row, which setting the value alone leaves. */
function empty(input: HTMLInputElement | null) {
  if (!input?.value) return;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '');
  input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }));
}

/** A click that opens a link elsewhere, such as a new tab, leaves the results as they are. */
const opensElsewhere = (e: React.MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;

/**
 * A search field whose results drop below it: links and commands in one list, best first. Words in `items` match as
 * they’re typed, and `search` adds what another search finds. The arrow keys move, Enter opens, and Escape closes the
 * results, then clears the text, then goes on to the screen.
 */
export function CommandSearch(props: CommandSearchProps) {
  const { label, placeholder, className } = props;
  const l = withLabels(commandLabels, props.labels);
  const id = React.useId();
  const [query, setQuery] = React.useState('');
  const [wanted, setWanted] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const results = useResults(props, query);
  const open = wanted && (results.query !== '' || results.count > 0);
  const choose = (item: CommandItem, e: React.MouseEvent) => {
    if (item.href && opensElsewhere(e)) return;
    setWanted(false);
    setQuery('');
    item.onSelect?.();
  };
  return (
    <Autocomplete.Root {...useRoot(results, query, setQuery)} open={open} onOpenChange={setWanted} openOnInputClick autoHighlight={results.query ? 'always' : true}>
      <div className={cn('ld-field ld-search', className)}>
        <label className="ld-sr-only" htmlFor={id}>{label}</label>
        <Autocomplete.InputGroup className="ld-search-box">
          <Glass />
          <Autocomplete.Input
            id={id}
            ref={inputRef}
            type="search"
            aria-autocomplete="list"
            enterKeyHint="go"
            className="ld-field-input ld-search-input"
            placeholder={placeholder ?? label}
            onKeyDown={(e) => {
              if (e.key !== 'Escape' || e.nativeEvent.isComposing) return;
              // Base UI would keep an Escape with nothing left to close or clear, once a row has been chosen.
              if (!open && query === '') { e.preventBaseUIHandler(); return; }
              // One layer per press, and PageHeader's Escape leaves a handled press alone.
              e.preventDefault();
              e.stopPropagation();
              e.preventBaseUIHandler();
              if (open) setWanted(false);
              else empty(inputRef.current);
            }}
          />
          {query !== '' ? (
            <button type="button" className="ld-search-clear" aria-label={l.clear(label)} onClick={() => { empty(inputRef.current); inputRef.current?.focus(); }}><Cross /></button>
          ) : null}
        </Autocomplete.InputGroup>
      </div>
      <Autocomplete.Portal>
        <ThemeScope>
          <Autocomplete.Positioner className="ld-menu-positioner" sideOffset={6} align="start">
            <Autocomplete.Popup className="ld-menu ld-cmd-popup" aria-label={label}>
              <Rows results={results} label={label} onChoose={choose} />
              {results.query ? <div className="ld-cmd-foot"><Status results={results} labels={l} /></div> : null}
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </ThemeScope>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}

/** Finds an open modal, Lede's or another library's, whose keys the palette leaves alone. */
const modalOpen = () => document.querySelector('[role="alertdialog"], [role="dialog"]:is([data-open], [data-state="open"]), [aria-modal="true"]:not([data-closed], [data-state="closed"]), dialog:modal') !== null;

/**
 * A modal that finds a page, a record or a command from anywhere: ⌘K, or Ctrl K, opens and closes it. Focus opens in
 * its field with the first result highlighted, the arrow keys move, and Enter follows the link or runs the command.
 * Escape clears the text, then closes, and focus returns to where it was unless the choice moved it, as a new page does.
 */
export function CommandPalette(props: CommandPaletteProps) {
  const { label, placeholder, trigger, shortcut = 'k', onOpenChange, className } = props;
  const l = withLabels(commandLabels, props.labels);
  const [inner, setInner] = React.useState(props.defaultOpen ?? false);
  const open = props.open ?? inner;
  const [query, setQuery] = React.useState('');
  const results = useResults(props, query);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const popupRef = React.useRef<HTMLDivElement>(null);
  const setOpen = (next: boolean) => {
    if (props.open === undefined) setInner(next);
    onOpenChange?.(next);
  };

  const press = React.useRef<(e: KeyboardEvent) => void>(undefined);
  React.useLayoutEffect(() => {
    press.current = (e) => {
      if (!shortcut || e.defaultPrevented || e.isComposing || e.altKey || e.shiftKey) return;
      if (isApple() ? !e.metaKey || e.ctrlKey : !e.ctrlKey || e.metaKey) return;
      const letter = shortcut.toLowerCase();
      // A keyboard that types no Latin letters, such as a Russian one, is read by where the key sits.
      if (e.key.toLowerCase() !== letter && !(e.key > '\u007f' && e.code === `Key${letter.toUpperCase()}`)) return;
      if (!open && modalOpen()) return;
      e.preventDefault();
      if (!e.repeat) setOpen(!open);
    };
  });
  React.useEffect(() => {
    if (!shortcut) return undefined;
    const on = (e: KeyboardEvent) => press.current?.(e);
    document.addEventListener('keydown', on);
    return () => document.removeEventListener('keydown', on);
  }, [shortcut]);

  // Opened again before it had finished closing, it starts over.
  React.useLayoutEffect(() => { if (open) empty(inputRef.current); }, [open]);

  const choose = (item: CommandItem, e: React.MouseEvent) => {
    // The rows are still there while the palette fades out, and a second Enter would choose again.
    if (!open) { e.preventDefault(); return; }
    if (item.href && opensElsewhere(e)) return;
    setOpen(false);
    item.onSelect?.();
  };
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next, details) => {
        // Escape backs out one layer per press: the text, then the palette.
        if (!next && details.reason === 'escape-key' && query !== '') {
          details.cancel();
          empty(inputRef.current);
        } else setOpen(next);
      }}
      onOpenChangeComplete={(now) => { if (!now) setQuery(''); }}
    >
      {trigger ? <Dialog.Trigger render={trigger} /> : null}
      <Dialog.Portal>
        <ThemeScope>
          <Dialog.Backdrop className="ld-dialog-backdrop" />
          <Dialog.Viewport className="ld-dialog-viewport ld-cmd-viewport">
            <Dialog.Popup
              ref={popupRef}
              className={cn('ld-dialog ld-cmd', className)}
              aria-label={label}
              initialFocus={inputRef}
              // A chosen link's page has focus by now, and keeps it.
              finalFocus={() => {
                const at = document.activeElement;
                return !at || at === document.body || !!popupRef.current?.contains(at);
              }}
            >
              <Autocomplete.Root {...useRoot(results, query, setQuery)} open inline autoHighlight="always">
                <div className="ld-cmd-head">
                  <Autocomplete.InputGroup className="ld-search-box ld-cmd-box">
                    <Glass />
                    <Autocomplete.Input ref={inputRef} type="search" aria-autocomplete="list" enterKeyHint="go" className="ld-search-input ld-cmd-input" aria-label={label} placeholder={placeholder ?? label} />
                  </Autocomplete.InputGroup>
                  <Dialog.Close className="ld-cmd-close">{l.close}</Dialog.Close>
                </div>
                <Rows results={results} label={label} onChoose={choose} />
                <div className="ld-cmd-foot">
                  <Status results={results} labels={l} />
                  <span className="ld-cmd-keys" aria-hidden="true">
                    <kbd className="ld-kbd">↑</kbd><kbd className="ld-kbd">↓</kbd> {l.keys.move} <kbd className="ld-kbd">↵</kbd> {l.keys.open}
                  </span>
                </div>
              </Autocomplete.Root>
            </Dialog.Popup>
          </Dialog.Viewport>
        </ThemeScope>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export interface CommandButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type'> {
  /** The button’s text, such as “Search”. */
  label: string;
  /** The palette’s `shortcut`, shown after the label as ⌘K or Ctrl K. Default `'k'`. `false` shows none. */
  shortcut?: string | false;
  ref?: React.Ref<HTMLButtonElement>;
}

/** A button drawn as a search field, with the keys that do the same: a CommandPalette’s `trigger`. */
export function CommandButton({ label, shortcut = 'k', className, ...button }: CommandButtonProps) {
  // The keys depend on the device, so a server’s markup leaves them out.
  const [apple, setApple] = React.useState<boolean | null>(null);
  React.useEffect(() => setApple(isApple()), []);
  const letter = shortcut ? shortcut.toUpperCase() : null;
  const known = letter !== null && apple !== null;
  return (
    <button {...button} type="button" className={cn('ld-cmd-button', className)} aria-keyshortcuts={known ? `${apple ? 'Meta' : 'Control'}+${letter}` : undefined}>
      <Glass />
      <span className="ld-cmd-button-label">{label}</span>
      {known ? <kbd className="ld-kbd" aria-hidden="true">{apple ? `⌘${letter}` : `Ctrl ${letter}`}</kbd> : null}
    </button>
  );
}
