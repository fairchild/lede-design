'use client';

import * as React from 'react';
import { Field } from '@base-ui/react/field';
import { cn } from './cn';

export interface SelectOption { value: string; label: string; disabled?: boolean }
/** Options under a heading, drawn as an `<optgroup>`. */
export interface SelectGroup { label: string; options: Array<SelectOption | string> }
export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'className' | 'multiple' | 'children'> {
  /** The field’s name, a real `<label>`. */
  label: React.ReactNode;
  /** The choices, in the order they show. A string is its own value and label, and a group puts its options under a heading. */
  options: Array<SelectOption | SelectGroup | string>;
  /** The first line while nothing is chosen, such as “Choose a team”. Its value is `''`, so a `required` field needs a real choice. Without it the first option is chosen at first. */
  placeholder?: string;
  /** Helper text, linked to the select with `aria-describedby`. */
  hint?: React.ReactNode;
  /** Error message. It marks the field invalid and replaces the hint. Word it as the fix, such as “Choose a team.” */
  error?: React.ReactNode;
  size?: 'md' | 'lg';
  /** On the wrapper `<div>` that holds the label, the select and the hint. */
  className?: string;
  ref?: React.Ref<HTMLSelectElement>;
}

const option = (o: SelectOption | string) => {
  const { value, label, disabled } = typeof o === 'string' ? { value: o, label: o, disabled: undefined } : o;
  return <option key={value} value={value} disabled={disabled}>{label}</option>;
};

/**
 * A labeled native `<select>` on Base UI Field, for one choice from a list too long to show at once. The browser draws
 * the open list, so typing to find an option, a phone’s picker and form submission are its own. Other attributes and
 * `ref` go on the `<select>`.
 */
export function Select({ label, options, placeholder, hint, error, size, className, ...control }: SelectProps) {
  return (
    <Field.Root invalid={!!error} className={cn('ld-field', size === 'lg' && 'ld-field-lg', className)}>
      <Field.Label className="ld-field-label">{label}</Field.Label>
      <div className="ld-select-box">
        <Field.Control
          className="ld-field-input ld-select-input"
          render={(
            <select>
              {placeholder !== undefined ? <option value="" hidden={control.required}>{placeholder}</option> : null}
              {options.map((o) => (typeof o !== 'string' && 'options' in o
                ? <optgroup key={`group:${o.label}`} label={o.label}>{o.options.map(option)}</optgroup>
                : option(o)))}
            </select>
          )}
          {...(control as unknown as React.ComponentProps<typeof Field.Control>)}
        />
        <svg className="ld-select-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="m5 6.5 3-3 3 3m-6 3 3 3 3-3" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {error ? (
        <Field.Error match className="ld-field-hint">{error}</Field.Error>
      ) : hint ? (
        <Field.Description className="ld-field-hint">{hint}</Field.Description>
      ) : null}
    </Field.Root>
  );
}
