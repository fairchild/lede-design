'use client';

import * as React from 'react';
import { flushSync } from 'react-dom';
import { announce } from '@react-aria/live-announcer';
import { PageHeader } from '../blocks/page-header';
import { Button } from '../button';
import { Checkbox } from '../checkbox';
import { useLinkComponent } from '../link';
import { TextField } from '../text-field';

export interface SignInProvider {
  id: string;
  /** Its name alone, such as “Google”. The button says “Continue with Google”. */
  name: string;
  /** Its mark, an inline `<svg>`. */
  icon?: React.ReactNode;
  /** Starts the provider's own sign-in. A returned promise holds the screen until it settles. */
  onSelect: () => void | Promise<void>;
}
export interface SignInFlowProps {
  /** The screen's `<h1>`, such as “Sign in to Daybook”. */
  title: string;
  /** One line under it. */
  summary?: React.ReactNode;
  /**
   * Signs in with a password, and adds the password field. As with every callback here, a returned promise holds the
   * form until it settles, and a rejection shows its `Error` message, so word it for the person: “That email and
   * password don’t match.” Go to the next screen once it resolves.
   */
  onPassword?: (values: { email: string; password: string }) => void | Promise<void>;
  /** Signs in with a code sent by email: `send` mails it, and `verify` checks what the person typed. */
  code?: {
    send: (email: string) => void | Promise<void>;
    verify: (values: { email: string; code: string }) => void | Promise<void>;
  };
  /** Other accounts to sign in with, above the form. */
  providers?: SignInProvider[];
  /** The email at first, such as the last one used on this device. */
  defaultEmail?: string;
  /** Where “Forgot password?” goes. */
  forgotHref?: string;
  /** Where a new person goes, such as `{ href: '/sign-up', label: 'Create an account' }`. */
  signUp?: { href: string; label: string };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RETRY = 'That didn’t work. Try again.';
type Field = 'email' | 'password' | 'code';
const MISSING: Record<Field, string> = {
  email: 'Enter a complete email address, like name@example.com.',
  password: 'Enter your password.',
  code: 'Enter the code from the email.',
};
type Action = 'password' | 'send' | 'resend' | 'verify' | `provider:${string}`;

/**
 * Hero flow: signing in with a password, a code sent by email or another account, in any mix. The fields are named so
 * password managers and a phone's code suggestion fill them. What went wrong shows by the form and is read aloud, and
 * the person's email stays. It does no fetching: your callbacks sign in.
 */
export function SignInFlow({ title, summary, onPassword, code, providers = [], defaultEmail = '', forgotHref, signUp }: SignInFlowProps) {
  const Link = useLinkComponent();
  const [values, setValues] = React.useState<Record<Field, string>>({ email: defaultEmail, password: '', code: '' });
  const [errors, setErrors] = React.useState<Partial<Record<Field, string>>>({});
  const [sentTo, setSentTo] = React.useState<string>();
  const [running, setRunning] = React.useState<Action>();
  const [failure, setFailure] = React.useState('');
  const [shown, setShown] = React.useState(false);
  const inputs = React.useRef<Partial<Record<Field, HTMLInputElement | null>>>({});
  const checkboxId = React.useId();

  const valid = (field: Field, value: string) => (field === 'email' ? EMAIL.test(value.trim()) : value.trim() !== '');
  const field = (name: Field) => ({
    ref: (el: HTMLInputElement | null) => { inputs.current[name] = el; },
    name,
    value: values[name],
    error: errors[name],
    readOnly: !!running,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const { value } = e.currentTarget;
      setValues((now) => ({ ...now, [name]: value }));
      if (errors[name] && valid(name, value)) setErrors((now) => ({ ...now, [name]: undefined }));
    },
  });

  /** Whether each field is filled in. When one isn't, it says so and focus goes to the first. */
  const check = (...fields: Field[]) => {
    const wrong = fields.filter((name) => !valid(name, values[name]));
    flushSync(() => { setErrors(Object.fromEntries(wrong.map((name) => [name, MISSING[name]]))); setFailure(''); });
    const input = wrong.length ? inputs.current[wrong[0]] : undefined;
    // The move reads the field with its error. Focus already there fires no event, so then the error is announced.
    if (input && input === document.activeElement) announce(MISSING[wrong[0]], 'polite', 1000);
    else input?.focus();
    return !wrong.length;
  };
  const run = async (action: Action, work: () => void | Promise<void>, then?: () => void) => {
    if (running) return;
    setRunning(action);
    setFailure('');
    try {
      await work();
      then?.();
    } catch (error) {
      setFailure((error instanceof Error && error.message.trim()) || RETRY);
    } finally {
      setRunning(undefined);
    }
  };
  const email = values.email.trim();
  const send = () => {
    if (!running && check('email')) {
      void run('send', () => code!.send(email), () => {
        flushSync(() => { setSentTo(email); setValues((now) => ({ ...now, code: '' })); setErrors({}); setRunning(undefined); });
        inputs.current.code?.focus();
      });
    }
  };
  const another = () => {
    flushSync(() => { setSentTo(undefined); setErrors({}); setFailure(''); });
    inputs.current.email?.focus();
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (running) return;
    if (sentTo !== undefined) {
      if (check('code')) void run('verify', () => code!.verify({ email: sentTo, code: values.code.trim() }));
    } else if (!onPassword) send();
    else if (check('email', 'password')) void run('password', () => onPassword({ email, password: values.password }));
  };
  const busy = { 'aria-disabled': running ? true : undefined } as const;
  const problem = failure ? <p className="ld-sign-in-error" role="alert">{failure}</p> : null;

  return (
    <div className="ld-flow ld-sign-in">
      <PageHeader title={title} summary={summary} />
      {sentTo === undefined ? (
        <>
          {providers.length ? (
            <div className="ld-sign-in-providers">
              {providers.map((p) => (
                <Button key={p.id} block size="lg" icon={p.icon} {...busy} onClick={() => void run(`provider:${p.id}`, p.onSelect)}>
                  {running === `provider:${p.id}` ? `Opening ${p.name}…` : `Continue with ${p.name}`}
                </Button>
              ))}
            </div>
          ) : null}
          {onPassword || code ? (
            <form aria-label="Sign in with email" aria-busy={running ? true : undefined} noValidate onSubmit={submit} className="ld-form-body">
              <TextField label="Email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required {...field('email')} />
              {onPassword ? (
                <div className="ld-sign-in-password">
                  <TextField label="Password" type={shown ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="none" spellCheck={false} required {...field('password')} />
                  <label className="ld-checkbox-field" htmlFor={checkboxId}>
                    <Checkbox id={checkboxId} checked={shown} onChange={(e) => setShown(e.currentTarget.checked)} />
                    <span className="ld-checkbox-label">Show password</span>
                  </label>
                </div>
              ) : null}
              {problem}
              <Button type="submit" variant="filled" size="lg" block {...busy}>
                {running === 'password' ? 'Signing in…' : running === 'send' && !onPassword ? 'Sending…' : onPassword ? 'Sign in' : 'Email me a code'}
              </Button>
              {onPassword && code ? <Button variant="plain" block {...busy} onClick={send}>{running === 'send' ? 'Sending…' : 'Email me a code'}</Button> : null}
            </form>
          ) : problem}
          {(onPassword && forgotHref) || signUp ? (
            <p className="ld-sign-in-links">
              {onPassword && forgotHref ? <Link href={forgotHref}>Forgot password?</Link> : null}
              {signUp ? <Link href={signUp.href}>{signUp.label}</Link> : null}
            </p>
          ) : null}
        </>
      ) : (
        <form aria-label="Sign in with a code" aria-busy={running ? true : undefined} noValidate onSubmit={submit} className="ld-form-body">
          <TextField label="Code" hint={`We sent it to ${sentTo}.`} inputMode="numeric" autoComplete="one-time-code" required {...field('code')} />
          {problem}
          <Button type="submit" variant="filled" size="lg" block {...busy}>{running === 'verify' ? 'Signing in…' : 'Sign in'}</Button>
          <div className="ld-sign-in-again">
            <Button variant="plain" {...busy} onClick={() => void run('resend', () => code!.send(sentTo), () => announce('New code sent.', 'polite', 1000))}>
              {running === 'resend' ? 'Sending…' : 'Send a new code'}
            </Button>
            <Button variant="plain" {...busy} onClick={() => { if (!running) another(); }}>Use another email</Button>
          </div>
        </form>
      )}
    </div>
  );
}
