'use client';

import * as React from 'react';
import { Button } from '../button';
import { Checkbox } from '../checkbox';
import { RadioGroup, type RadioOption } from '../radio-group';
import { TextField } from '../text-field';
import { withLabels } from '../cn';
import { AgentFrame } from './agent-frame';

export interface AgentQuestion {
  /** Unique in the set, and the key of its answer. */
  id: string;
  /** What the agent needs to know, such as “Which day suits you?” */
  question: string;
  /** One line under it, such as why it matters. */
  hint?: string;
  /** The answers to choose from, the likeliest first. Without any, the person types one. */
  options?: Array<RadioOption | string>;
  /** More than one option can be chosen. Default `false`. */
  multiple?: boolean;
  /** Adds an option that opens a text field, for an answer the agent didn't think of. Default `true`. */
  other?: boolean;
}

/** Each question's id, and what was chosen or typed. A question with one answer has a list of one. */
export type AgentAnswers = Record<string, string[]>;

/** AgentQuestions' own words. Override any of them through `labels`; the rest stay English. */
export interface AgentQuestionsLabels {
  /** The status while it waits, and once it's answered. */
  waiting: string;
  answered: string;
  /** The option that opens a text field, and that field's label. */
  other: string;
  otherField: string;
  /** Shown under a question sent without an answer. */
  missing: string;
  send: string;
  skip: string;
}

export const agentQuestionsLabels: AgentQuestionsLabels = {
  waiting: 'Needs you',
  answered: 'Answered',
  other: 'Something else',
  otherField: 'Your answer',
  missing: 'Answer this one.',
  send: 'Send answers',
  skip: 'Skip',
};

export interface AgentQuestionsProps {
  /** The takeaway, such as “2 questions before I book”. It names the block. */
  title: React.ReactNode;
  /** Ask as few as the agent can go on with. Three is a lot. */
  questions: AgentQuestion[];
  /** Runs with every answer once each question has one. Set `answers` to show them. */
  onAnswer: (answers: AgentAnswers) => void;
  /** Shows a Skip button, for questions the agent can go on without. */
  onSkip?: () => void;
  /** What the person answered. The form gives way to the questions and their answers. */
  answers?: AgentAnswers;
  /** One line after the status, such as what the agent does next. */
  summary?: React.ReactNode;
  /** The agent's own `<svg>` icon or `<img>` in place of the spark, for a product with more than one agent. */
  icon?: React.ReactNode;
  /** Level of the title's heading. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Words to use in place of the English defaults in `agentQuestionsLabels`. */
  labels?: Partial<AgentQuestionsLabels>;
  /** Classes for the `<section>`. */
  className?: string;
}

/** The value of the option that opens the text field. An option of the agent's can't have it. */
const OTHER = '\u0000other';
interface Draft { chosen: string[]; typed: string }
const EMPTY: Draft = { chosen: [], typed: '' };

const optionOf = (option: RadioOption | string): RadioOption => (typeof option === 'string' ? { value: option, label: option } : option);
/** What a draft comes to: the options chosen, with the typed text in place of “Something else”. */
function answerOf(question: AgentQuestion, { chosen, typed }: Draft): string[] {
  const text = typed.trim();
  if (!question.options?.length) return text ? [text] : [];
  return [...new Set(chosen.flatMap((value) => (value === OTHER ? (text ? [text] : []) : [value])))];
}

/**
 * Questions an agent needs answered before it goes on, in one form: radios, checkboxes or a text field for each, with
 * room for an answer it didn't offer. Nothing is chosen at first. Once answered, it shows what was asked and said.
 */
export function AgentQuestions({ title, questions, onAnswer, onSkip, answers, summary, labels, ...frame }: AgentQuestionsProps) {
  const l = withLabels(agentQuestionsLabels, labels);
  const status = answers ? { tone: 'positive', label: l.answered } as const : { tone: 'caution', label: l.waiting } as const;
  return (
    <AgentFrame {...frame} title={title} status={status} summary={summary} pending={!answers} announcement={status.label}>
      {answers ? (
        <dl className="ld-agent-answers">
          {questions.map((q) => (
            <div key={q.id}>
              <dt>{q.question}</dt>
              {(answers[q.id] ?? []).map((value) => <dd key={value}>{q.options?.map(optionOf).find((o) => o.value === value)?.label ?? value}</dd>)}
            </div>
          ))}
        </dl>
      ) : <Form questions={questions} onAnswer={onAnswer} onSkip={onSkip} labels={l} />}
    </AgentFrame>
  );
}

function Form({ questions, onAnswer, onSkip, labels: l }: { questions: AgentQuestion[]; onAnswer: (answers: AgentAnswers) => void; onSkip?: () => void; labels: AgentQuestionsLabels }) {
  const [drafts, setDrafts] = React.useState<Record<string, Draft>>({});
  const [tried, setTried] = React.useState(false);
  const form = React.useRef<HTMLFormElement>(null);
  const draftOf = (q: AgentQuestion) => drafts[q.id] ?? EMPTY;
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const answers = questions.map((q) => [q.id, answerOf(q, draftOf(q))] as const);
    const missing = answers.findIndex(([, answer]) => !answer.length);
    if (missing < 0) return onAnswer(Object.fromEntries(answers));
    setTried(true);
    // The field that's missing words comes last in its question, after the option that opened it.
    const controls = form.current?.querySelectorAll('.ld-agent-question')[missing]?.querySelectorAll<HTMLElement>('input:enabled');
    const typing = draftOf(questions[missing]).chosen.includes(OTHER);
    return (typing ? controls?.[controls.length - 1] : controls?.[0])?.focus();
  };
  return (
    <form ref={form} noValidate onSubmit={send} className="ld-agent-form">
      {questions.map((q) => (
        <Question
          key={q.id}
          question={q}
          draft={draftOf(q)}
          change={(next) => setDrafts((all) => ({ ...all, [q.id]: { ...(all[q.id] ?? EMPTY), ...next } }))}
          error={tried && !answerOf(q, draftOf(q)).length ? l.missing : undefined}
          labels={l}
        />
      ))}
      <div className="ld-agent-foot">
        {onSkip ? <Button onClick={onSkip}>{l.skip}</Button> : null}
        <Button type="submit" variant="filled">{l.send}</Button>
      </div>
    </form>
  );
}

function Question({ question: q, draft, change, error, labels: l }: {
  question: AgentQuestion; draft: Draft; change: (next: Partial<Draft>) => void; error?: string; labels: AgentQuestionsLabels;
}) {
  const typed = { value: draft.typed, onChange: (e: React.ChangeEvent<HTMLInputElement>) => change({ typed: e.target.value }) };
  if (!q.options?.length) return <div className="ld-agent-question"><TextField label={q.question} hint={q.hint} error={error} {...typed} /></div>;
  const options = [...q.options.map(optionOf), ...(q.other === false ? [] : [{ value: OTHER, label: l.other }])];
  const typing = draft.chosen.includes(OTHER);
  return (
    <div className="ld-agent-question">
      {q.multiple ? (
        <Several label={q.question} hint={q.hint} error={typing ? undefined : error} options={options} value={draft.chosen} onValueChange={(chosen) => change({ chosen })} />
      ) : (
        <RadioGroup label={q.question} hint={q.hint} error={typing ? undefined : error} options={options} value={draft.chosen[0] ?? ''} onValueChange={(value) => change({ chosen: [value] })} />
      )}
      {typing ? <TextField label={l.otherField} error={error} {...typed} /> : null}
    </div>
  );
}

/** RadioGroup's layout with checkboxes in it. */
function Several({ label, hint, error, options, value, onValueChange }: {
  label: string; hint?: string; error?: string; options: RadioOption[]; value: string[]; onValueChange: (value: string[]) => void;
}) {
  const id = React.useId();
  return (
    <fieldset className="ld-field ld-radios" data-invalid={error ? '' : undefined} aria-describedby={[hint ? `${id}-hint` : '', error ? `${id}-error` : ''].join(' ').trim() || undefined}>
      <legend className="ld-field-label">{label}</legend>
      {hint ? <p id={`${id}-hint`} className="ld-field-hint">{hint}</p> : null}
      {options.map((o, i) => (
        <label key={o.value} className="ld-checkbox-field ld-radio-field">
          <Checkbox
            checked={value.includes(o.value)}
            disabled={o.disabled}
            aria-invalid={error ? true : undefined}
            aria-labelledby={`${id}-${i}`}
            aria-describedby={o.hint ? `${id}-${i}-hint` : undefined}
            onChange={(e) => onValueChange(e.target.checked ? [...value, o.value] : value.filter((v) => v !== o.value))}
          />
          <span className="ld-checkbox-label">
            <span id={`${id}-${i}`}>{o.label}</span>
            {o.hint ? <span id={`${id}-${i}-hint`} className="ld-radio-hint">{o.hint}</span> : null}
          </span>
        </label>
      ))}
      {error ? <p id={`${id}-error`} className="ld-field-hint">{error}</p> : null}
    </fieldset>
  );
}
