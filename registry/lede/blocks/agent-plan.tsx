import * as React from 'react';
import { StatusText } from '../status-text';
import { withLabels } from '../cn';
import type { StatusTone } from '../tone';
import { AgentFrame } from './agent-frame';

/** Where one step stands. `'skipped'` is a step the agent or the person decided against. */
export type AgentStepState = 'todo' | 'doing' | 'done' | 'failed' | 'skipped';

export interface AgentPlanStep {
  /** Unique in the plan; keys the row. */
  id: string;
  /** What the step does, verb first, such as “Move the 1:1 to Wednesday”. */
  title: React.ReactNode;
  /** One line under it, such as what it found or why it failed. */
  detail?: React.ReactNode;
  /** Default `'todo'`. */
  state?: AgentStepState;
}

/** AgentPlan's own words. Override any of them through `labels`; the rest stay English. */
export interface AgentPlanLabels {
  /** The plan's status in words. */
  proposed: string;
  working: string;
  done: string;
  failed: string;
  /** The count after the status. */
  progress: (p: { done: number; count: number }) => string;
  /** The count before anything has started. */
  length: (count: number) => string;
  /** Each step's state in words. `todo` shows none. */
  step: Record<Exclude<AgentStepState, 'todo'>, string>;
}

export const agentPlanLabels: AgentPlanLabels = {
  proposed: 'Needs you',
  working: 'Working',
  done: 'Done',
  failed: 'Stopped',
  progress: ({ done, count }) => `${done} of ${count} done`,
  length: (count) => (count === 1 ? '1 step' : `${count} steps`),
  step: { doing: 'Now', done: 'Done', failed: 'Failed', skipped: 'Skipped' },
};

export interface AgentPlanProps {
  /** What the plan is for, such as “Plan for the offsite”. It names the block. */
  title: React.ReactNode;
  steps: AgentPlanStep[];
  /** The plan waits for the person's yes, so nothing has run. It draws a dashed edge. Default `false`. */
  proposed?: boolean;
  /** Buttons under the steps, such as Start and Change it while it's `proposed`, or Stop while it runs. */
  actions?: React.ReactNode;
  /** The agent's own `<svg>` icon or `<img>` in place of the spark, for a product with more than one agent. */
  icon?: React.ReactNode;
  /** Level of the title's heading. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Words to use in place of the English defaults in `agentPlanLabels`. */
  labels?: Partial<AgentPlanLabels>;
  /** Classes for the `<section>`. */
  className?: string;
}

const TONE: Record<Exclude<AgentStepState, 'todo'>, StatusTone> = { doing: 'neutral', done: 'positive', failed: 'critical', skipped: 'neutral' };

/**
 * What an agent means to do, and how far it is: an ordered list of steps under a one-line count. Give it the steps as
 * they stand, and it works out the status. The count is read to assistive tech as it changes.
 */
export function AgentPlan({ title, steps, proposed = false, actions, labels, ...frame }: AgentPlanProps) {
  const l = withLabels(agentPlanLabels, labels);
  const states = steps.map((step) => step.state ?? 'todo');
  const settled = states.filter((state) => state === 'done' || state === 'skipped').length;
  const status = proposed ? { tone: 'caution', label: l.proposed } as const
    : states.includes('failed') ? { tone: 'critical', label: l.failed } as const
      : settled === steps.length ? { tone: 'positive', label: l.done } as const
        : { tone: 'neutral', label: l.working } as const;
  const count = proposed ? l.length(steps.length) : l.progress({ done: settled, count: steps.length });
  return (
    <AgentFrame {...frame} title={title} status={status} summary={count} pending={proposed} announcement={`${status.label}, ${count}`}>
      <ol className="ld-plan">
        {steps.map((step, i) => {
          const state = states[i];
          return (
            <li key={step.id} className="ld-plan-step" data-state={state} aria-current={state === 'doing' ? 'step' : undefined}>
              <span className="ld-step-mark" aria-hidden="true">{state === 'done' ? '✓' : state === 'failed' ? '!' : i + 1}</span>
              <span className="ld-plan-text">
                <span className="ld-plan-title">{step.title}</span>
                {step.detail ? <span className="ld-plan-detail">{step.detail}</span> : null}
              </span>
              {state !== 'todo' ? <StatusText tone={TONE[state]}>{l.step[state]}</StatusText> : null}
            </li>
          );
        })}
      </ol>
      {/* Keyed by status, so a button that means something new is a new one, and focus follows the new status. */}
      {actions ? <div key={status.label} className="ld-agent-foot">{actions}</div> : null}
    </AgentFrame>
  );
}
