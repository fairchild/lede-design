import { Page } from '@/components/lede/blocks/page';
import { PageHeader } from '@/components/lede/blocks/page-header';
import { SummaryCard } from '@/components/lede/blocks/summary-card';
import { ListGroup, ListRow } from '@/components/lede/list';
import { StatusText } from '@/components/lede/status-text';

// A server component: everything here renders on the server and takes no function.
export default async function Today() {
  const hosts = await Promise.resolve([
    { name: 'edge-1', region: 'Oregon', state: 'Running', tone: 'positive' as const },
    { name: 'edge-2', region: 'Frankfurt', state: 'Failed', tone: 'critical' as const },
  ]);
  return (
    <Page render={<main />}>
        <PageHeader title="Hosts" summary="1 of 2 needs a look" />
        <SummaryCard title="Uptime" figure="99.2%" summary="edge-2 went down at 9:40." headingLevel={2} />
        <ListGroup title="All hosts" summary="1 failed">
          {hosts.map((h) => <ListRow key={h.name} title={h.name} subtitle={h.region} trailing={<StatusText tone={h.tone}>{h.state}</StatusText>} />)}
          <ListRow title="Manage hosts" href="/work" />
        </ListGroup>
    </Page>
  );
}
