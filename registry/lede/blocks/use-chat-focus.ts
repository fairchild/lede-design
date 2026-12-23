'use client';

import * as React from 'react';
import { lastInputWasTouch } from '../input-modality';

const focusIsLost = () => !document.activeElement || document.activeElement === document.body;

function useFocusWhenGone(isShown: boolean, takeFocus: () => void) {
  const wasShown = React.useRef(isShown);
  React.useEffect(() => {
    const isGone = wasShown.current && !isShown;
    wasShown.current = isShown;
    if (isGone && focusIsLost()) takeFocus();
  });
}

interface FocusOptions {
  autoFocus: boolean;
  composer: React.RefObject<HTMLTextAreaElement | null>;
  viewport: React.RefObject<HTMLElement | null>;
  controlsShown: { stop: boolean; tryAgain: boolean; jumpToLatest: boolean };
}

export function useChatFocus({ autoFocus, composer, viewport, controlsShown }: FocusOptions) {
  const restFocus = () => {
    const keepsKeyboardDown = lastInputWasTouch() && document.activeElement !== composer.current;
    const restingPlace = (keepsKeyboardDown ? viewport.current : composer.current) ?? viewport.current;
    restingPlace?.focus({ preventScroll: true });
  };
  React.useEffect(() => {
    if (autoFocus) composer.current?.focus();
  }, []);
  useFocusWhenGone(controlsShown.stop, restFocus);
  useFocusWhenGone(controlsShown.tryAgain, restFocus);
  useFocusWhenGone(controlsShown.jumpToLatest, restFocus);
  return restFocus;
}
