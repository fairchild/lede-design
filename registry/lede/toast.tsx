'use client';

import * as React from 'react';
import { Toast as Base } from '@base-ui/react/toast';
import { Button } from './button';
import { withLabels } from './cn';
import type { NoticeAction } from './notice';
import { ThemeScope } from './theme-provider';
import type { StatusTone } from './tone';

export interface ToastOptions {
  /** What happened, in words, such as “Invoice sent”. */
  text: React.ReactNode;
  /** Default `'neutral'`, which draws no dot. */
  tone?: StatusTone;
  /** One thing to do about it, such as Undo. The toast closes once it’s pressed. */
  action?: NoticeAction;
  /** How long it stays, in ms. `0` keeps it until it’s closed. Default 6000, and `0` for one with an `action` or a `'critical'` tone, so nobody has to race it. */
  timeout?: number;
}
export interface ToastProviderProps {
  children: React.ReactNode;
  /** The most toasts in view at once. Older ones wait out of sight. Default 3. */
  limit?: number;
  /** Words the toasts add, for another language. */
  labels?: Partial<ToastLabels>;
}
export interface ToastLabels {
  /** Names the region that holds the toasts. */
  region: string;
  /** Names each toast’s close button. */
  close: string;
}
interface ToastData { tone: StatusTone; action?: NoticeAction }

const LABELS: ToastLabels = { region: 'Notifications', close: 'Dismiss' };

/**
 * Holds the toasts `useToast` shows, above the page: at the top of a narrow screen and at the bottom corner of a wide
 * one. Wrap the app in one, inside ThemeProvider. A pointer or keyboard focus on a toast holds it open, F6 moves focus
 * to the toasts, and a swipe sends one away.
 */
export function ToastProvider({ children, limit = 3, labels }: ToastProviderProps) {
  const l = withLabels(LABELS, labels);
  return (
    <Base.Provider limit={limit}>
      {children}
      <Base.Portal>
        <ThemeScope>
          <Base.Viewport className="ld-toasts" aria-label={l.region}><Toasts closeLabel={l.close} /></Base.Viewport>
        </ThemeScope>
      </Base.Portal>
    </Base.Provider>
  );
}

const Cross = () => (
  <svg viewBox="0 0 16 16" fill="none"><path d="m4 4 8 8m0-8-8 8" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" /></svg>
);

function Toasts({ closeLabel }: { closeLabel: string }) {
  const { toasts, close } = Base.useToastManager<ToastData>();
  return toasts.map((toast) => {
    const { tone, action } = toast.data!;
    return (
      <Base.Root key={toast.id} toast={toast} className="ld-notice ld-toast" swipeDirection={['left', 'right']}>
        {tone !== 'neutral' ? <span className={`ld-status ld-status-${tone}`} aria-hidden="true"><span className="ld-status-dot" /></span> : null}
        <Base.Title render={<span />} className="ld-notice-text" />
        {action ? <Button variant="plain" onClick={() => { close(toast.id); action.onSelect(); }}>{action.label}</Button> : null}
        {/* Base UI's Close hides itself from assistive tech while toasts are stacked. These never are. */}
        <Button variant="plain" className="ld-notice-dismiss" aria-label={closeLabel} icon={<Cross />} onClick={() => close(toast.id)} />
      </Base.Root>
    );
  });
}

/**
 * Shows a message above the page, for news with no place in it, such as a background job that ended. Where the change
 * is on screen, a Notice beside it is easier to find. It returns a function that takes `ToastOptions`, shows the toast
 * and gives back a function that closes it.
 */
export function useToast(): (options: ToastOptions) => () => void {
  const { add, close } = Base.useToastManager<ToastData>();
  return React.useCallback(({ text, tone = 'neutral', action, timeout }) => {
    // Base UI hides a high-priority toast from assistive tech until it has focus, so every one is read politely.
    const id = add({
      title: text,
      timeout: timeout ?? (action || tone === 'critical' ? 0 : 6000),
      data: { tone, action },
    });
    return () => close(id);
  }, [add, close]);
}
