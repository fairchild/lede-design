'use client';

import * as React from 'react';
import { GlassBar } from '../glass-bar';
import { useLinkComponent } from '../link';
import { cn, withLabels } from '../cn';

export interface ShellNavItem { value: string; label: string; href: string; icon?: React.ReactNode; }
/** AppShell's own words. Override any of them through `labels`; the rest stay English. */
export interface AppShellLabels {
  /** The skip link's text. */
  skipToContent: string;
}

export const appShellLabels: AppShellLabels = { skipToContent: 'Skip to content' };

export interface AppShellProps {
  /** Product name or wordmark, shown at the top of the sidebar. */
  brand: React.ReactNode;
  /** Three to five places. Sidebar on wide screens, a floating GlassBar on narrow ones. */
  nav: ShellNavItem[];
  /** The current place, marked with `aria-current="page"`. Its label also names `<main>`. */
  current: string;
  /** Accessible name of the primary navigation. Default `'Primary'`. */
  navLabel?: string;
  /** Extra sidebar content between the brand and the nav, on wide screens only, such as a CommandButton that opens search. */
  sidebarHeader?: React.ReactNode;
  /** Extra sidebar content under the nav, on wide screens only, such as a footer link. */
  sidebarFooter?: React.ReactNode;
  /** The `<main>`'s id, which the skip link targets. Default `'main'`; give each shell its own when a page has two. */
  mainId?: string;
  /** Words to use in place of the English defaults in `appShellLabels`. */
  labels?: Partial<AppShellLabels>;
  children: React.ReactNode;
  className?: string;
}

/**
 * Page layout: a skip link, a `<nav>` and a `<main>`, `id="main"` unless `mainId` says otherwise. Wide screens get a sidebar, and narrow screens get the
 * same places in a bottom GlassBar. CSS shows only one of the two navs at a time, so assistive tech meets exactly one
 * "Primary" landmark.
 */
export function AppShell(props: AppShellProps) {
  const Link = useLinkComponent();
  const label = props.navLabel ?? 'Primary';
  const mainId = props.mainId ?? 'main';
  const l = withLabels(appShellLabels, props.labels);
  return (
    <div className={cn('ld-shell', props.className)}>
      <a className="ld-skip" href={`#${mainId}`}>{l.skipToContent}</a>
      <nav className="ld-shell-sidebar" aria-label={label}>
        <div className="ld-shell-brand">{props.brand}</div>
        {props.sidebarHeader ?? null}
        <ul className="ld-shell-nav">
          {props.nav.map((it) => (
            <li key={it.value}>
              <Link className="ld-shell-link" href={it.href} aria-current={it.value === props.current ? 'page' : undefined}>
                {it.icon ? <span className="ld-shell-icon" aria-hidden="true">{it.icon}</span> : null}
                <span>{it.label}</span>
              </Link>
            </li>
          ))}
        </ul>
        {props.sidebarFooter ? <div className="ld-shell-footer">{props.sidebarFooter}</div> : null}
      </nav>
      <main id={mainId} className="ld-shell-main" tabIndex={-1} aria-label={props.nav.find((it) => it.value === props.current)?.label}>
        {props.children}
      </main>
      <div className="ld-shell-tabbar">
        <GlassBar aria-label={label} items={props.nav} value={props.current} />
      </div>
    </div>
  );
}
