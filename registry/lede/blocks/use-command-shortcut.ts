'use client';

import * as React from 'react';

const OPEN_MODAL = '[role="alertdialog"], [role="dialog"]:is([data-open], [data-state="open"]), [aria-modal="true"]:not([data-closed], [data-state="closed"]), dialog:modal';

export const isAppleDevice = () => /mac|iphone|ipad|ipod/i.test(navigator.platform);

function hasOnlyCommandKey(event: KeyboardEvent) {
  const [command, other] = isAppleDevice() ? [event.metaKey, event.ctrlKey] : [event.ctrlKey, event.metaKey];
  return command && !other && !event.altKey && !event.shiftKey;
}

function isLetter(event: KeyboardEvent, letter: string) {
  const typesLatin = event.key <= '\u007f';
  return event.key.toLowerCase() === letter.toLowerCase() || (!typesLatin && event.code === `Key${letter.toUpperCase()}`);
}

export function useCommandShortcut(letter: string | false, open: boolean, toggle: () => void) {
  const latest = React.useRef({ open, toggle });
  React.useLayoutEffect(() => { latest.current = { open, toggle }; });

  React.useEffect(() => {
    if (!letter) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || !hasOnlyCommandKey(event) || !isLetter(event, letter)) return;
      if (!latest.current.open && document.querySelector(OPEN_MODAL)) return;
      event.preventDefault();
      if (!event.repeat) latest.current.toggle();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [letter]);
}
