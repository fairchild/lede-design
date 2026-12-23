'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { LinkProvider, type LinkComponent } from '@/components/lede/link';

const RouterLink: LinkComponent = ({ href, ref, ...props }) =>
  /^(https?:|mailto:|tel:|#)/.test(href) ? <a ref={ref} href={href} {...props} /> : <Link ref={ref} href={href} {...props} />;

/** A server component can't pass a component to a client one, so the provider and its adapter share this file. */
export function RouterLinks({ children }: { children: ReactNode }) {
  return <LinkProvider component={RouterLink}>{children}</LinkProvider>;
}
