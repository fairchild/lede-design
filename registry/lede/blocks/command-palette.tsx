'use client';

import * as React from 'react';
import { Autocomplete } from '@base-ui/react/autocomplete';
import { Dialog } from '@base-ui/react/dialog';
import { cn, withLabels } from '../cn';
import { ThemeScope } from '../theme-provider';
import {
  clearAsTyping, comboboxProps, commandLabels, CommandResultList, CommandStatus, followsInPlace, SearchGlyph, type CommandLabels, type CommandSearchProps,
} from './command-results';
import { useCommandResults, type CommandItem } from './use-command-results';
import { isAppleDevice, useCommandShortcut } from './use-command-shortcut';

export { CommandSearch } from './command-search';
export { commandLabels, type CommandLabels, type CommandSearchProps } from './command-results';
export type { CommandItem } from './use-command-results';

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

function useOpenState({ open: controlled, defaultOpen = false, onOpenChange }: CommandPaletteProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const setOpen = (next: boolean) => {
    setUncontrolled(next);
    onOpenChange?.(next);
  };
  return [controlled ?? uncontrolled, setOpen] as const;
}

function useCloseOnHistoryChange(open: boolean, close: () => void) {
  const latestClose = React.useRef(close);
  React.useLayoutEffect(() => { latestClose.current = close; });
  React.useEffect(() => {
    if (!open) return undefined;
    const onPopState = () => latestClose.current();
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [open]);
}

const KeyHints = ({ keys }: { keys: CommandLabels['keys'] }) => (
  <span className="ld-cmd-keys" aria-hidden="true">
    <kbd className="ld-kbd">↑</kbd><kbd className="ld-kbd">↓</kbd> {keys.move} <kbd className="ld-kbd">↵</kbd> {keys.open}
  </span>
);

/**
 * A modal that finds a page, a record or a command from anywhere: ⌘K, or Ctrl K, opens and closes it. Focus opens in
 * its field with the first result highlighted, the arrow keys move, and Enter follows the link or runs the command.
 * Escape clears the text, then closes, and focus returns to where it was unless the choice moved it, as a new page does.
 */
export function CommandPalette(props: CommandPaletteProps) {
  const { label, placeholder = label, trigger, shortcut = 'k', className } = props;
  const labels = withLabels(commandLabels, props.labels);
  const [open, setOpen] = useOpenState(props);
  const [query, setQuery] = React.useState('');
  const results = useCommandResults(props, query);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const popupRef = React.useRef<HTMLDivElement>(null);
  const openingRef = React.useRef<{ input: EventTarget; opener: HTMLElement | null }>(null);

  useCommandShortcut(shortcut, open, () => setOpen(!open));
  useCloseOnHistoryChange(open, () => setOpen(false));
  React.useLayoutEffect(() => { if (open) clearAsTyping(inputRef.current); }, [open]);

  const changeOpen = (next: boolean, details: Dialog.Root.ChangeEventDetails) => {
    const clearsFirst = details.reason === 'escape-key' && query !== '';
    if (!clearsFirst) return setOpen(next);
    details.cancel();
    clearAsTyping(inputRef.current);
  };

  const choose = (item: CommandItem, click: React.MouseEvent) => {
    if (!open) return click.preventDefault();
    if (!followsInPlace(item, click)) return;
    setOpen(false);
    item.onSelect?.();
  };

  const rememberOpener = (event: React.FocusEvent) => {
    const isNewOpening = openingRef.current?.input !== event.currentTarget;
    if (isNewOpening) openingRef.current = { input: event.currentTarget, opener: event.relatedTarget as HTMLElement | null };
  };

  const focusOnClose = () => {
    const opener = openingRef.current?.opener;
    const focused = document.activeElement;
    const focusMovedOn = focused && focused !== document.body && !popupRef.current?.contains(focused);
    if (focusMovedOn) return false;
    return opener?.isConnected ? opener : true;
  };

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen} onOpenChangeComplete={(isOpen) => { if (!isOpen) setQuery(''); }}>
      {trigger ? <Dialog.Trigger render={trigger} /> : null}
      <Dialog.Portal>
        <ThemeScope>
          <Dialog.Backdrop className="ld-dialog-backdrop" />
          <Dialog.Viewport className="ld-dialog-viewport ld-cmd-viewport">
            <Dialog.Popup ref={popupRef} className={cn('ld-dialog ld-cmd', className)} aria-label={label} initialFocus={inputRef} finalFocus={focusOnClose}>
              <Autocomplete.Root {...comboboxProps(results, query, setQuery)} open inline autoHighlight="always">
                <div className="ld-cmd-head">
                  <Autocomplete.InputGroup className="ld-search-box ld-cmd-box">
                    <SearchGlyph />
                    <Autocomplete.Input ref={inputRef} autoFocus onFocus={rememberOpener} type="search" aria-autocomplete="list" enterKeyHint="go" className="ld-search-input ld-cmd-input" aria-label={label} placeholder={placeholder} />
                  </Autocomplete.InputGroup>
                  <Dialog.Close className="ld-cmd-close">{labels.close}</Dialog.Close>
                </div>
                <CommandResultList results={results} label={label} onChoose={choose} />
                <div className="ld-cmd-foot">
                  <CommandStatus results={results} labels={labels} />
                  {results.groups.length ? <KeyHints keys={labels.keys} /> : null}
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

function useShortcutHint(shortcut: string | false) {
  const [isApple, setIsApple] = React.useState<boolean>();
  React.useEffect(() => setIsApple(isAppleDevice()), []);
  if (!shortcut || isApple === undefined) return undefined;
  const letter = shortcut.toUpperCase();
  return isApple ? { aria: `Meta+${letter}`, text: `⌘${letter}` } : { aria: `Control+${letter}`, text: `Ctrl ${letter}` };
}

/** A button drawn as a search field, with the keys that do the same: a CommandPalette’s `trigger`. */
export function CommandButton({ label, shortcut = 'k', className, ...button }: CommandButtonProps) {
  const hint = useShortcutHint(shortcut);
  return (
    <button {...button} type="button" className={cn('ld-cmd-button', className)} aria-keyshortcuts={hint?.aria}>
      <SearchGlyph />
      <span className="ld-cmd-button-label">{label}</span>
      {hint ? <kbd className="ld-kbd" aria-hidden="true">{hint.text}</kbd> : null}
    </button>
  );
}
