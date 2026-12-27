'use client';

import * as React from 'react';
import { Autocomplete } from '@base-ui/react/autocomplete';
import { cn, withLabels } from '../cn';
import { ThemeScope } from '../theme-provider';
import {
  clearAsTyping, comboboxProps, commandLabels, CommandResultList, CommandStatus, followsInPlace, SearchGlyph, type CommandSearchProps,
} from './command-results';
import { useCommandResults, type CommandItem } from './use-command-results';

const ClearGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" />
  </svg>
);

/**
 * A search field whose results drop below it: links and commands in one list, best first. Words in `items` match as
 * they’re typed, and `search` adds what another search finds. The arrow keys move, Enter opens, and Escape closes the
 * results, then clears the text, then goes on to the screen.
 */
export function CommandSearch(props: CommandSearchProps) {
  const { label, placeholder = label, className } = props;
  const labels = withLabels(commandLabels, props.labels);
  const fieldId = React.useId();
  const [query, setQuery] = React.useState('');
  const [wantsResults, setWantsResults] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const results = useCommandResults(props, query);
  const open = wantsResults && (results.query !== '' || results.groups.length > 0);

  const choose = (item: CommandItem, click: React.MouseEvent) => {
    if (!followsInPlace(item, click)) return;
    setWantsResults(false);
    setQuery('');
    item.onSelect?.();
  };

  const clear = () => {
    clearAsTyping(inputRef.current);
    inputRef.current?.focus();
  };

  const backOutOneLayer = (event: React.KeyboardEvent & { preventBaseUIHandler: () => void }) => {
    if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
    event.preventBaseUIHandler();
    if (!open && query === '') return;
    event.preventDefault();
    event.stopPropagation();
    if (open) setWantsResults(false);
    else clear();
  };

  return (
    <Autocomplete.Root {...comboboxProps(results, query, setQuery)} open={open} onOpenChange={setWantsResults} openOnInputClick autoHighlight={results.query ? 'always' : true}>
      <div className={cn('ld-field ld-search', className)}>
        <label className="ld-sr-only" htmlFor={fieldId}>{label}</label>
        <Autocomplete.InputGroup className="ld-search-box">
          <SearchGlyph />
          <Autocomplete.Input
            id={fieldId}
            ref={inputRef}
            type="search"
            aria-autocomplete="list"
            enterKeyHint="go"
            className="ld-field-input ld-search-input"
            placeholder={placeholder}
            onKeyDown={backOutOneLayer}
          />
          {query !== '' ? <button type="button" className="ld-search-clear" aria-label={labels.clear(label)} onClick={clear}><ClearGlyph /></button> : null}
        </Autocomplete.InputGroup>
      </div>
      <Autocomplete.Portal>
        <ThemeScope>
          <Autocomplete.Positioner className="ld-menu-positioner" sideOffset={6} align="start">
            <Autocomplete.Popup className="ld-menu ld-cmd-popup" aria-label={label}>
              <CommandResultList results={results} label={label} onChoose={choose} />
              {results.query ? <div className="ld-cmd-foot"><CommandStatus results={results} labels={labels} /></div> : null}
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </ThemeScope>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
