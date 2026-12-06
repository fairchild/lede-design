import * as React from 'react';
import { AgentChanges, type AgentChange } from '@/components/lede/blocks/agent-changes';

const ARCHIVED: AgentChange[] = [
  { id: 'n1', title: 'This week in design systems', detail: 'Component Weekly · Nov 28' },
  { id: 'n2', title: 'Your November statement is ready', detail: 'Northwind Bank · Nov 27' },
  { id: 'n3', title: '5 talks we liked this month', detail: 'Frontend Digest · Nov 25' },
];

export function ArchivedByAssistant() {
  const [undone, setUndone] = React.useState(false);
  return (
    <AgentChanges
      title={undone ? '3 messages back in the Inbox' : '3 archived by the assistant'}
      state={undone ? 'undone' : 'applied'}
      summary="Newsletters older than a week"
      changes={ARCHIVED}
      actions={undone ? [] : [{ label: 'Undo', onSelect: () => setUndone(true) }]}
    />
  );
}
