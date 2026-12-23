import type { Metadata } from 'next';
import { Hosts } from './hosts';

export const metadata: Metadata = { title: 'Manage hosts · Lede on Next.js' };

export default function Work() {
  return <Hosts rows={[{ id: 'edge-1', region: 'Oregon' }, { id: 'edge-2', region: 'Frankfurt' }]} />;
}
