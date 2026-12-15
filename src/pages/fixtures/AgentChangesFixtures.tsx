import * as React from 'react';
import { AgentChanges, type AgentChangesState } from '@lede/blocks/agent-changes';
import { Button } from '@lede/button';
import { PageHeader } from '@lede/blocks/page-header';

/**
 * AgentChanges whose actions return a Promise that the test settles by hand, for tests/agent-changes.spec.ts: the
 * block is busy until it settles, a second press does nothing, and a failure frees the actions again.
 */
export function AgentChangesFixtures() {
  const [state, setState] = React.useState<AgentChangesState>('proposed');
  const [runs, setRuns] = React.useState(0);
  const settle = React.useRef<{ resolve: () => void; reject: (e: Error) => void } | null>(null);
  const roundTrip = (then: AgentChangesState) => () => {
    setRuns((n) => n + 1);
    return new Promise<void>((resolve, reject) => { settle.current = { resolve, reject }; })
      .then(() => setState(then))
      .catch(() => undefined);
  };
  return (
    <div className="ld-flow">
      <PageHeader title="Agent changes fixtures" summary="Slow actions, for the automated tests." />
      <section aria-label="Slow actions" className="docs-section">
        <AgentChanges
          title={state === 'proposed' ? '2 changes from the assistant' : state === 'applied' ? '2 settings changed by the assistant' : '2 changes discarded'}
          state={state}
          headingLevel={2}
          changes={[{ id: 'a', title: 'Email digest', before: 'Every message', after: 'Daily' }, { id: 'b', title: 'Quiet hours', before: 'Off', after: 'On' }]}
          actions={state === 'proposed' ? [
            { label: 'Apply 2 changes', tone: 'primary', onSelect: roundTrip('applied') },
            { label: 'Discard…', onSelect: roundTrip('discarded'), confirm: { title: 'Discard 2 changes?', confirmLabel: 'Discard' } },
          ] : [{ label: 'Start over', onSelect: () => setState('proposed') }]}
        />
        <p data-testid="runs">{runs}</p>
        <Button variant="gray" onClick={() => settle.current?.resolve()}>Finish the round trip</Button>
        <Button variant="gray" onClick={() => settle.current?.reject(new Error('offline'))}>Fail the round trip</Button>
      </section>
    </div>
  );
}
