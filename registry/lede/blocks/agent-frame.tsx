'use client';

import * as React from 'react';
import { StatusText } from '../status-text';
import { cn } from '../cn';
import type { StatusTone } from '../tone';
import { AgentGlyph } from './agent-changes';

export interface AgentFrameProps {
  title: React.ReactNode;
  /** The agent's own `<svg>` icon or `<img>` in place of the spark. */
  icon?: React.ReactNode;
  status: { tone: StatusTone; label: string };
  summary?: React.ReactNode;
  /** The person hasn't answered yet, which draws a dashed edge. */
  pending: boolean;
  /** The status in words, read with the title when it changes with focus elsewhere. */
  announcement: string;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  className?: string;
  children?: React.ReactNode;
}

/**
 * The head and edge that AgentPlan and AgentQuestions share. When a change takes away the control that had focus, focus
 * moves to the title, which then reads the new status.
 */
export function AgentFrame({ title, icon, status, summary, pending, announcement, headingLevel = 3, className, children }: AgentFrameProps) {
  const H = `h${headingLevel}` as 'h3';
  const id = React.useId();
  const titleRef = React.useRef<HTMLHeadingElement>(null);
  const focused = React.useRef<Element | null>(null);
  React.useLayoutEffect(() => {
    if (!focused.current || focused.current.isConnected) return;
    focused.current = null;
    if (document.activeElement === document.body) titleRef.current?.focus();
  });
  const [said, setSaid] = React.useState('');
  const shown = React.useRef(announcement);
  React.useEffect(() => {
    if (shown.current === announcement) return;
    shown.current = announcement;
    setSaid(titleRef.current === document.activeElement ? '' : `${announcement}: ${titleRef.current?.textContent ?? ''}`);
  }, [announcement]);
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn('ld-agent', pending ? 'ld-agent-pending' : 'ld-agent-made', className)}
      onFocus={(e) => { focused.current = e.target; }}
      onBlur={() => { focused.current = null; }}
    >
      <p className="ld-sr-only" role="status">{said}</p>
      <div className="ld-agent-head">
        <span className="ld-agent-badge" aria-hidden="true">{icon || <AgentGlyph />}</span>
        <div className="ld-agent-text">
          <H ref={titleRef} id={`${id}-title`} aria-describedby={`${id}-summary`} tabIndex={-1} className="ld-agent-title">{title}</H>
          <p id={`${id}-summary`} className="ld-agent-summary">
            <StatusText tone={status.tone}>{status.label}</StatusText>
            {summary ? <> · {summary}</> : null}
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}
