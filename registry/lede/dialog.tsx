'use client';

import * as React from 'react';
import { Dialog as Base } from '@base-ui/react/dialog';
import { Button } from './button';
import type { ButtonProps } from './button';
import { cn } from './cn';
import { ThemeScope } from './theme-provider';

export interface DialogProps {
  /** What the dialog is for, such as “Invite people”. It’s a heading, and it names the dialog. */
  title: React.ReactNode;
  /** One line under the title. It describes the dialog. */
  description?: React.ReactNode;
  /** The dialog’s body, which scrolls when it’s taller than the window. */
  children?: React.ReactNode;
  /** Buttons at the bottom, which stay in view while the body scrolls. A Button with `type="submit"` and `form` submits a form in the body. */
  actions?: React.ReactNode;
  /** The control that opens the dialog, such as a Button. Leave it unset and pass `open` to open it from elsewhere. */
  trigger?: React.ReactElement;
  /** Whether the dialog is open, for a parent that controls it. */
  open?: boolean;
  /** Whether the dialog is open at first. Default `false`. */
  defaultOpen?: boolean;
  /** Called with the new state when the dialog opens or closes, by a button, Escape, a press outside or the trigger. */
  onOpenChange?: (open: boolean) => void;
  /** Keeps the dialog open on a press outside it, for a form whose answers would be lost. Escape and Close still close it. Default `false`. */
  keepOnOutsidePress?: boolean;
  /** What takes focus when the dialog opens. Default: the body’s first field, or the title when it has none or the dialog was opened by touch. */
  initialFocus?: React.RefObject<HTMLElement | null>;
  /** Where focus goes when the dialog closes. Default: the trigger, or the control that had focus when it opened. */
  finalFocus?: React.RefObject<HTMLElement | null>;
  /** The Close button’s name. Default “Close”. */
  closeLabel?: string;
  /** Classes for the dialog’s box. */
  className?: string;
}

const FIELD = ':is(input:not([type="hidden"]), select, textarea):not(:disabled)';

/**
 * A modal for a short task that keeps the screen behind it: Base UI Dialog, named by its title, with a Close button, a
 * body that scrolls and actions that stay in view. On a narrow screen it’s a sheet at the bottom of the window. Focus
 * stays inside while it’s open and returns to where it was. For a yes or no, use AlertDialog.
 */
export function Dialog({
  title, description, children, actions, trigger, open, defaultOpen, onOpenChange, keepOnOutsidePress = false, initialFocus,
  finalFocus, closeLabel = 'Close', className,
}: DialogProps) {
  const titleRef = React.useRef<HTMLHeadingElement>(null);
  const bodyRef = React.useRef<HTMLDivElement>(null);
  return (
    <Base.Root open={open} defaultOpen={defaultOpen} onOpenChange={(o) => onOpenChange?.(o)} disablePointerDismissal={keepOnOutsidePress}>
      {trigger ? <Base.Trigger render={trigger} /> : null}
      <Base.Portal>
        <ThemeScope>
          <Base.Backdrop className="ld-dialog-backdrop" />
          <Base.Viewport className="ld-dialog-viewport ld-sheet-viewport">
            <Base.Popup
              className={cn('ld-dialog ld-sheet', className)}
              initialFocus={initialFocus ?? ((how) => (how === 'touch' ? null : bodyRef.current?.querySelector<HTMLElement>(FIELD)) ?? titleRef.current)}
              finalFocus={finalFocus}
            >
              <div className="ld-sheet-head">
                <Base.Title ref={titleRef} tabIndex={-1} className="ld-dialog-title">{title}</Base.Title>
                <Base.Close
                  render={<Button variant="plain" className="ld-sheet-close" aria-label={closeLabel} icon={(
                    <svg viewBox="0 0 16 16" fill="none"><path d="m4 4 8 8m0-8-8 8" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" /></svg>
                  )} />}
                />
                {description ? <Base.Description className="ld-dialog-description">{description}</Base.Description> : null}
              </div>
              {children ? <Body ref={bodyRef} title={titleRef}>{children}</Body> : null}
              {actions ? <div className="ld-dialog-actions ld-sheet-actions">{actions}</div> : null}
            </Base.Popup>
          </Base.Viewport>
        </ThemeScope>
      </Base.Portal>
    </Base.Root>
  );
}

/** The body. While it's taller than its room it's a region of its own that takes focus, so the arrow keys scroll it. */
function Body({ ref, title, children }: { ref: React.RefObject<HTMLDivElement | null>; title: React.RefObject<HTMLHeadingElement | null>; children: React.ReactNode }) {
  const inner = React.useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = React.useState(false);
  React.useLayoutEffect(() => {
    const box = ref.current;
    if (!box || !inner.current || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => setScrolls(box.scrollHeight > box.clientHeight + 1));
    ro.observe(box);
    ro.observe(inner.current);
    return () => ro.disconnect();
  }, [ref]);
  return (
    <div ref={ref} className="ld-sheet-body" {...(scrolls ? { role: 'region', tabIndex: 0, 'aria-labelledby': title.current?.id } : {})}>
      <div ref={inner} className="ld-sheet-content">{children}</div>
    </div>
  );
}

/** A Button that closes the Dialog around it, such as Cancel in its `actions`. It takes Button’s props. */
export function DialogClose(props: ButtonProps) {
  return <Base.Close render={<Button {...props} />} />;
}
