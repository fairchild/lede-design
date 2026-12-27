'use client';

import * as React from 'react';
import { cn } from './cn';

export interface RadioOption {
  value: string;
  label: React.ReactNode;
  /** A line under the label that says what the choice means. Assistive tech reads it as the radio’s description. */
  hint?: React.ReactNode;
  disabled?: boolean;
}
export interface RadioGroupProps extends Omit<React.ComponentProps<'fieldset'>, 'children' | 'defaultValue' | 'onChange'> {
  /** The question the options answer, rendered as the group’s `<legend>`. */
  label: React.ReactNode;
  /** Hides the `<legend>` from sight and keeps it for assistive tech, for a group whose question already shows above it. Default `false`. */
  hideLabel?: boolean;
  options: Array<RadioOption | string>;
  /** Controlled choice. `''` is no choice. */
  value?: string;
  /** The choice at first, when uncontrolled. Default none, so the person has to choose. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Helper text under the label. */
  hint?: React.ReactNode;
  /** Error message, which marks the group invalid. Word it as the fix, such as “Choose how to deliver it.” */
  error?: React.ReactNode;
  /** Form field name. Defaults to a generated id. */
  name?: string;
  /** The form the radios belong to, by id, when the group sits outside it. */
  form?: string;
  /** A choice is needed before the form submits. */
  required?: boolean;
}

/**
 * A native `<fieldset>` of radio inputs, one to a row, for a choice whose options need a line of their own. Arrow keys
 * and form submission come from the browser. `name`, `form` and `required` go on each radio; other HTML attributes and
 * `ref` go on the `<fieldset>`.
 */
export function RadioGroup({
  label, hideLabel = false, options, value, defaultValue = '', onValueChange, hint, error, name, form, required,
  className, 'aria-describedby': describedBy, ...rest
}: RadioGroupProps) {
  const id = React.useId();
  const described = [describedBy, hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ');
  return (
    <fieldset
      role="radiogroup"
      aria-labelledby={`${id}-label`}
      aria-required={required || undefined}
      {...rest}
      aria-invalid={error ? true : undefined}
      aria-describedby={described || undefined}
      data-invalid={error ? '' : undefined}
      className={cn('ld-field ld-radios', className)}
    >
      <legend id={`${id}-label`} className={hideLabel ? 'ld-sr-only' : 'ld-field-label'}>{label}</legend>
      {hint ? <p id={`${id}-hint`} className="ld-field-hint ld-radios-hint">{hint}</p> : null}
      {options.map((o, i) => {
        const { value: own, label: text, hint: note, disabled }: RadioOption = typeof o === 'string' ? { value: o, label: o } : o;
        return (
          <label key={own} className="ld-checkbox-field ld-radio-field">
            <span className="ld-checkbox">
              <input
                type="radio"
                className="ld-radio-input"
                name={name ?? id}
                form={form}
                required={required}
                disabled={disabled}
                value={own}
                {...(value === undefined ? { defaultChecked: own === defaultValue } : { checked: own === value })}
                aria-labelledby={`${id}-${i}`}
                aria-describedby={note ? `${id}-${i}-hint` : undefined}
                onChange={() => onValueChange?.(own)}
              />
              <span className="ld-radio-box" aria-hidden="true" />
            </span>
            <span className="ld-checkbox-label">
              <span id={`${id}-${i}`}>{text}</span>
              {note ? <span id={`${id}-${i}-hint`} className="ld-radio-hint">{note}</span> : null}
            </span>
          </label>
        );
      })}
      {error ? <p id={`${id}-error`} className="ld-field-hint">{error}</p> : null}
    </fieldset>
  );
}
