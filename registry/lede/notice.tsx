'use client';

import * as React from 'react';
import { announce } from '@react-aria/live-announcer';
import { Button } from './button';
import { cn } from './cn';
import type { StatusTone } from './tone';

export interface NoticeAction { label: string; onSelect: () => void }
export interface NoticeProps {
  /** What happened or what to know, in words. The tone only adds color. */
  children: React.ReactNode;
  /** Default `'neutral'`, which draws no dot. */
  tone?: StatusTone;
  /** One thing to do about it, such as Undo or Try again. */
  action?: NoticeAction;
  /** Shows a Dismiss button and runs when it’s pressed. The parent takes the notice away and moves focus to what comes next. */
  onDismiss?: () => void;
  /** The Dismiss button’s name. Default “Dismiss”. */
  dismissLabel?: string;
  /**
   * Reads the notice to assistive tech when it appears and when its words change: `'polite'` after what’s being read,
   * `'assertive'` at once, for a failure. Default `'off'`, for a notice that’s there when the page loads.
   */
  announceAs?: 'off' | 'polite' | 'assertive';
  className?: string;
}

/**
 * One line in the page about what just happened or what to know, with room for an action. It stays until the parent
 * takes it away. For a message that has no place in the page, use `useToast`.
 */
export function Notice({ children, tone = 'neutral', action, onDismiss, dismissLabel = 'Dismiss', announceAs = 'off', className }: NoticeProps) {
  const text = React.useRef<HTMLSpanElement>(null);
  const said = React.useRef('');
  React.useEffect(() => {
    const words = [text.current?.textContent, action?.label].filter(Boolean).join(' ');
    if (announceAs === 'off' || words === said.current) return;
    said.current = words;
    announce(words, announceAs, 1000);
  });
  return (
    <div className={cn('ld-notice', className)}>
      {tone !== 'neutral' ? <span className={`ld-status ld-status-${tone}`} aria-hidden="true"><span className="ld-status-dot" /></span> : null}
      <span ref={text} className="ld-notice-text">{children}</span>
      {action ? <Button variant="plain" onClick={action.onSelect}>{action.label}</Button> : null}
      {onDismiss ? <Button variant="plain" className="ld-notice-dismiss" aria-label={dismissLabel} icon={<Cross />} onClick={onDismiss} /> : null}
    </div>
  );
}

const Cross = () => (
  <svg viewBox="0 0 16 16" fill="none"><path d="m4 4 8 8m0-8-8 8" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" /></svg>
);
