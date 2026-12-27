'use client';

import * as React from 'react';
import { useRender } from '@base-ui/react/use-render';
import { mergeProps } from '@base-ui/react/merge-props';
import { cn } from './cn';

export const presets = ['blue', 'indigo', 'teal', 'green', 'orange', 'pink', 'graphite'] as const;
export type Preset = (typeof presets)[number];

export interface ThemeProviderProps extends useRender.ComponentProps<'div'> {
  /**
   * Unset inherits the nearest provider's, and is `'auto'` at the root. `'auto'` follows `prefers-color-scheme`.
   * `'inherit'` copies the nearest provider's, or the nearest `[data-theme]` ancestor's when no provider is above.
   */
  scheme?: 'auto' | 'inherit' | 'light' | 'dark';
  /**
   * Unset inherits the nearest provider's, and is `'auto'` at the root. `'auto'` follows `prefers-contrast: more`, and
   * `'high'` selects the `-hc` theme. `'inherit'` copies the nearest provider's, or the nearest `[data-theme]`
   * ancestor's when no provider is above.
   */
  contrast?: 'auto' | 'inherit' | 'standard' | 'high';
  /**
   * A preset name, or a hex color (`#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa`), for which `--primary-foreground` is
   * picked for you, from the color's opaque value. Another CSS color gets no pick: pass `accentForeground` with it.
   * Unset inherits the nearest provider's.
   */
  accent?: Preset | (string & {});
  /** Text color on primary fills, for a custom accent when the automatic pick is wrong. Inherited along with `accent`. */
  accentForeground?: string;
  /**
   * Corners, from roundest to squarest. `square` has no capsules. Unset inherits the nearest provider's, or `:root`'s
   * when no provider sets one. A provider that turns a look off (`look="lede"`) starts from Lede's corners: give it a
   * shape of its own to keep one.
   */
  shape?: 'soft' | 'crisp' | 'square';
  /**
   * Control heights, for buttons, fields and table hit targets. `'touch'` is for screens used with a finger: no control is
   * shorter than `--size-hit-min`, 44px. List rows and bar items keep `--size-hit-min` in every density.
   * Unset inherits the nearest provider's, or `:root`'s when no provider sets one. A provider that turns a look off starts
   * from Lede's density: give it one of its own to keep one.
   */
  density?: 'regular' | 'compact' | 'touch';
  /**
   * Glass material. Unset inherits the nearest provider's, and is `'regular'` at the root. Under
   * `prefers-reduced-transparency`, glass draws as `solid`.
   */
  glass?: 'regular' | 'solid';
  /**
   * A whole visual style over the same components, such as `'brutal'`, keyed on `data-look`: it applies once the look's
   * CSS is on the page, from the `@lede/look-skeuo`, `@lede/look-brutal` or `@lede/look-broadsheet` registry item. It
   * sets its own colors, corners, type, edges and depth; an accent picked here still replaces its accent, and high
   * contrast keeps Lede's -hc palette. Unset inherits the nearest provider's. `'lede'` turns a look off, and Lede's tokens apply again
   * inside it.
   */
  look?: 'lede' | (string & {});
  /** The wrapper's background. Default `'none'`. */
  surface?: 'none' | 'base' | 'grouped';
  /**
   * Token values by name, such as `{ radius: '18px' }`, set on the wrapper and carried into its portals. A nested
   * provider sets Lede's tokens again for its subtree, so pass the same `tokens` to it to keep them there.
   */
  tokens?: Record<string, string>;
}

function hexToRgb(c: string): number[] | null {
  const m = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(c.trim());
  if (!m) return null;
  // Alpha is dropped: the pick is for the color itself.
  let s = m[1];
  if (s.length <= 4) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
}
function luminance([r, g, b]: number[]) {
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
/** White or near-black (`#06111f`), whichever contrasts more with the given hex color. */
export function pickOnColor(hex: string): string | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const L = luminance(rgb);
  return 1.05 / (L + 0.05) >= (L + 0.05) / 0.0555 ? '#ffffff' : '#06111f';
}

function useMedia(query: string) {
  const subscribe = React.useCallback((changed: () => void) => {
    const media = window.matchMedia?.(query);
    media?.addEventListener('change', changed);
    return () => media?.removeEventListener('change', changed);
  }, [query]);
  // A server can't ask, so its markup says no. Hydration starts from that same answer and then asks.
  return React.useSyncExternalStore(subscribe, () => window.matchMedia?.(query).matches ?? false, () => false);
}

function accentVars(accent?: string, foreground?: string) {
  const vars: Record<string, string> = {};
  if (accent && (presets as readonly string[]).includes(accent)) vars['--primary'] = `var(--preset-${accent})`;
  else if (accent) {
    vars['--primary'] = accent;
    const on = foreground ?? pickOnColor(accent);
    if (on) vars['--primary-foreground'] = on;
  }
  if (foreground) vars['--primary-foreground'] = foreground;
  return vars;
}

interface Scope {
  /** The theme on a ThemeProvider's wrapper, without what paints or sizes that wrapper. */
  props: {
    className: string; 'data-theme': string; 'data-glass': string; 'data-shape'?: string; 'data-density'?: string; 'data-look'?: string;
    style: React.CSSProperties;
  };
  accent?: string;
  accentForeground?: string;
  /** Which halves of the theme follow the person's system, here or in the provider they're inherited from. */
  auto: { scheme: boolean; contrast: boolean };
  parent: Scope | null;
}

const ScopeContext = React.createContext<Scope | null>(null);

/**
 * Gives portalled content the theme of its nearest ThemeProvider. Place it directly inside any portal:
 * `<Dialog.Portal><ThemeScope><Dialog.Popup /></ThemeScope></Dialog.Portal>`.
 *
 * It renders the same scope as each provider above it, one element per provider, so the page's cascade applies
 * unchanged: `[data-theme]` blocks reset colors, an unset shape or density inherits and ancestor selectors match. A
 * provider's `surface`, `className`, `style` and other DOM props stay on its wrapper; theme values reach a portal
 * through props such as `accent` and `tokens`.
 */
export function ThemeScope({ children }: { children?: React.ReactNode }) {
  const nearest = React.useContext(ScopeContext);
  let content = children;
  for (let scope = nearest; scope; scope = scope.parent) content = <div {...scope.props}>{content}</div>;
  return content;
}

const never = () => () => {};

/** Runs before the page paints, on the ThemeProvider's element around the script. */
const FOLLOW_SYSTEM = `(function(s,c){
var el=document.currentScript.closest('.ld-theme'),is=function(q){return matchMedia(q).matches},was=el.dataset.theme;
var dark=s?is('(prefers-color-scheme: dark)'):/^dark/.test(was),high=c?is('(prefers-contrast: more)'):/-hc$/.test(was);
el.dataset.theme=(dark?'dark':'light')+(high?'-hc':'');el.classList.toggle('dark',dark);
})`;

/**
 * For a page rendered on a server, which can't know whether the person's system is dark: a small inline script that sets
 * the theme before the page first paints. Make it the first child of each ThemeProvider that follows the system. It
 * renders nothing once React has started, and nothing in an app that renders only in the browser.
 */
export function ThemeScript({ nonce }: {
  /** The page's Content Security Policy nonce, if it has one. */
  nonce?: string;
}) {
  const scope = React.useContext(ScopeContext);
  const onServer = React.useSyncExternalStore(never, () => false, () => true);
  if (!onServer || !scope || !(scope.auto.scheme || scope.auto.contrast)) return null;
  const { scheme, contrast } = scope.auto;
  return <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `${FOLLOW_SYSTEM}(${scheme},${contrast})` }} />;
}

/**
 * Sets scheme, contrast, accent, shape, density, glass and look for its subtree. Providers nest, and everything inside one
 * follows the nearest: Lede's tokens, motion set through `tokens`, high contrast, `glass="solid"` and `dark:` utilities.
 */
export function ThemeProvider(props: ThemeProviderProps) {
  const nearest = React.useContext(ScopeContext);
  const unset = nearest ? 'inherit' : 'auto';
  const {
    render, scheme = unset, contrast = unset, accent, accentForeground, shape, density,
    glass = (nearest?.props['data-glass'] ?? 'regular') as 'regular' | 'solid', look = nearest?.props['data-look'], surface = 'none', tokens,
    className, style, ...rest
  } = props;
  const ref = React.useRef<HTMLDivElement>(null);
  const [outer, setOuter] = React.useState('light');
  React.useLayoutEffect(() => {
    if (nearest || (scheme !== 'inherit' && contrast !== 'inherit')) return;
    const el = ref.current?.parentElement?.closest('[data-theme]');
    const id = el?.getAttribute('data-theme') ?? 'light';
    if (id !== outer) setOuter(id);
  });
  // The ancestor's theme can change with nothing here re-rendering, such as a page script toggling it, setting it after
  // this mounts or removing it, so any `data-theme` change on the page looks up the nearest one again.
  const inherits = !nearest && (scheme === 'inherit' || contrast === 'inherit');
  React.useEffect(() => {
    if (!inherits || typeof MutationObserver === 'undefined') return undefined;
    const read = () => setOuter(ref.current?.parentElement?.closest('[data-theme]')?.getAttribute('data-theme') ?? 'light');
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['data-theme'] });
    read();
    return () => observer.disconnect();
  }, [inherits]);
  const parentTheme = nearest?.props['data-theme'] ?? outer;
  const prefersDark = useMedia('(prefers-color-scheme: dark)');
  const prefersMore = useMedia('(prefers-contrast: more)');
  const dark = scheme === 'auto' ? prefersDark : scheme === 'inherit' ? parentTheme.startsWith('dark') : scheme === 'dark';
  const high = contrast === 'auto' ? prefersMore : contrast === 'inherit' ? parentTheme.endsWith('-hc') : contrast === 'high';
  const theme = (dark ? 'dark' : 'light') + (high ? '-hc' : '');
  const follows = (own: string, outerFollows: boolean | undefined) => own === 'auto' || (own === 'inherit' && !!outerFollows);
  const auto = { scheme: follows(scheme, nearest?.auto.scheme), contrast: follows(contrast, nearest?.auto.contrast) };

  const foreground = accentForeground;
  const brand = accent
    ? { accent, accentForeground: foreground }
    : { accent: nearest?.accent, accentForeground: foreground ?? nearest?.accentForeground };
  const vars = accentVars(brand.accent, brand.accentForeground);
  if (tokens) for (const [k, v] of Object.entries(tokens)) vars[`--${k.replace(/^--/, '')}`] = v;

  const scope: Scope = {
    props: {
      className: cn('ld-theme', dark && 'dark'), 'data-theme': theme, 'data-glass': glass, 'data-shape': shape, 'data-density': density,
      // `lede` is written only under a provider with a look, where it marks the root that turns that look off.
      'data-look': look === 'lede' && !nearest?.props['data-look'] ? undefined : look,
      style: vars as React.CSSProperties,
    },
    ...brand,
    auto,
    parent: nearest,
  };
  const wrapper = useRender({
    defaultTagName: 'div',
    render,
    ref,
    props: mergeProps<'div'>(
      {
        ...scope.props,
        className: cn(scope.props.className, className as string),
        'data-surface': surface,
        // ThemeScript may have set the theme before React arrives, which isn't a mistake to warn about.
        suppressHydrationWarning: auto.scheme || auto.contrast || undefined,
        style: { ...scope.props.style, ...(style as React.CSSProperties) },
      } as React.HTMLAttributes<HTMLDivElement>,
      rest,
    ),
  });
  return <ScopeContext.Provider value={scope}>{wrapper}</ScopeContext.Provider>;
}
