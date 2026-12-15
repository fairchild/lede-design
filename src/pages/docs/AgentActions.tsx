import * as React from 'react';
import { PageHeader } from '@lede/blocks/page-header';
import { AgentChanges, AgentMark, type AgentChange, type AgentChangesState } from '@lede/blocks/agent-changes';
import { ListGroup, ListRow } from '@lede/list';
import { Button } from '@lede/button';
import { CodeExample } from './CodeExample';
import { Live, ReferenceLinks } from './twin';

/* How a screen shows what an agent did, proposes or needs a person for. The Blocks page links here. */

export const NEWSLETTERS: AgentChange[] = [
  ['Component Weekly', 'This week in design systems', 'Nov 28'],
  ['Frontend Digest', '5 talks we liked this month', 'Nov 27'],
  ['The Pragmatic Type', 'Variable fonts, two years on', 'Nov 27'],
  ['Northwind Deals', 'Cyber Monday ends tonight', 'Nov 26'],
  ['Harbor Hall', 'December events at the Hall', 'Nov 26'],
  ['Component Weekly', 'Tokens, themes and the cascade', 'Nov 21'],
  ['Frontend Digest', 'Container queries in practice', 'Nov 20'],
  ['Ledger & Line', 'Your reading list for the holidays', 'Nov 20'],
  ['The Pragmatic Type', 'Setting numbers in tables', 'Nov 20'],
  ['Northwind Deals', 'Early access: the winter sale', 'Nov 19'],
  ['City Cycling', 'Ride report: the river loop', 'Nov 18'],
  ['Harbor Hall', 'Members’ night is back', 'Nov 17'],
  ['Ledger & Line', 'What we read in November', 'Nov 15'],
  ['City Cycling', 'Winter tires, a field guide', 'Nov 14'],
].map(([from, subject, date], i) => ({ id: `n${i + 1}`, title: subject, detail: `${from} · ${date}` }));

/** Done, with Undo: the inbox's one line. */
export function ArchivedDemo() {
  const [state, setState] = React.useState<AgentChangesState>('applied');
  const applied = state === 'applied';
  return (
    <AgentChanges
      title={applied ? '14 archived by the assistant' : '14 messages back in the Inbox'}
      state={state}
      summary="Newsletters older than a week"
      changes={NEWSLETTERS}
      actions={[applied ? { label: 'Undo', onSelect: () => setState('undone') } : { label: 'Archive them again', onSelect: () => setState('applied') }]}
    />
  );
}

interface Setting { id: string; title: string; from: string; to: string }
const SETTINGS: Setting[] = [
  { id: 'digest', title: 'Email digest', from: 'Every message', to: 'Daily at 8 AM' },
  { id: 'quiet', title: 'Quiet hours', from: 'Off', to: '6 PM to 8 AM' },
  { id: 'mentions', title: 'Notify me about', from: 'All', to: 'Mentions only' },
];

/** Proposed, then applied or discarded, with the rows it touches marked. */
function SettingsDemo() {
  const [state, setState] = React.useState<AgentChangesState>('proposed');
  const made = state === 'applied';
  const TITLE: Record<AgentChangesState, string> = {
    proposed: '3 changes from the assistant',
    'needs-you': '3 changes from the assistant',
    applied: '3 settings changed by the assistant',
    undone: '3 settings back as they were',
    discarded: '3 changes discarded',
  };
  return (
    <div className="docs-demo-col">
      <AgentChanges
        title={TITLE[state]}
        state={state}
        summary={state === 'proposed' ? 'You asked for fewer interruptions' : made ? 'You can undo this until you leave Settings' : 'Nothing changed'}
        changes={SETTINGS.map((s) => ({ id: s.id, title: s.title, before: s.from, after: s.to }))}
        defaultOpen
        actions={
          state === 'proposed' ? [
            { label: 'Apply 3 changes', tone: 'primary', onSelect: () => setState('applied') },
            { label: 'Discard', onSelect: () => setState('discarded') },
          ] : made ? [{ label: 'Undo', onSelect: () => setState('undone') }]
            : [{ label: 'Show the proposal again', onSelect: () => setState('proposed') }]
        }
      />
      <ListGroup title="Alerts" headingLevel={3}>
        {SETTINGS.map((s) => (
          <ListRow
            key={s.id}
            title={s.title}
            subtitle={made ? <AgentMark was={s.from} /> : undefined}
            value={made ? s.to : s.from}
          />
        ))}
      </ListGroup>
    </div>
  );
}

/** Needs you: a step only a person may take. */
function DraftsDemo() {
  const [state, setState] = React.useState<AgentChangesState>('needs-you');
  const TITLE: Record<AgentChangesState, string> = {
    proposed: 'The assistant wants to delete 2 drafts',
    'needs-you': 'The assistant wants to delete 2 drafts',
    applied: '2 drafts deleted, with your OK',
    undone: '2 drafts kept',
    discarded: '2 drafts kept',
  };
  return (
    <AgentChanges
      title={TITLE[state]}
      state={state}
      summary={state === 'needs-you' ? 'Deleting can’t be undone, so it waits for you' : undefined}
      changes={[
        { id: 'd1', title: 'Re: Venue for the offsite', detail: 'Draft · last edited Oct 2' },
        { id: 'd2', title: 'Untitled', detail: 'Draft · empty · last edited Sep 14' },
      ]}
      actions={state === 'needs-you' ? [
        {
          label: 'Delete 2 drafts…', tone: 'critical', onSelect: () => setState('applied'),
          confirm: { title: 'Delete 2 drafts?', description: 'The assistant found them unsent for over two months. You can’t undo this.', confirmLabel: 'Delete' },
        },
        { label: 'Keep them', onSelect: () => setState('discarded') },
      ] : state === 'discarded' ? [{ label: 'Ask again', onSelect: () => setState('needs-you') }] : []}
    />
  );
}

/* The code beside each pattern: the site shows it under the live example, and the Markdown build keeps it alone. */
const IMPORT = "import { AgentChanges, AgentMark, type AgentChange, type AgentChangesState } from '@/components/lede/blocks/agent-changes';";

const DONE_CODE = `${IMPORT}

// An async onSelect holds the block busy (aria-busy, its actions aria-disabled) until it settles.
function Archived({ archived, unarchive }: { archived: AgentChange[]; unarchive: () => Promise<void> }) {
  const [state, setState] = React.useState<AgentChangesState>('applied');
  return (
    <AgentChanges
      title={state === 'applied' ? \`\${archived.length} archived by the assistant\` : \`\${archived.length} messages back in the Inbox\`}
      state={state}
      summary="Newsletters older than a week"
      changes={archived}
      actions={state === 'applied' ? [{ label: 'Undo', onSelect: async () => { await unarchive(); setState('undone'); } }] : []}
    />
  );
}`;

const PROPOSED_CODE = `${IMPORT}

// The agent staged the changes; the person applies or discards them. Each changed row then carries AgentMark.
<AgentChanges
  title={state === 'proposed' ? '3 changes from the assistant' : '3 settings changed by the assistant'}
  state={state}
  summary={state === 'proposed' ? 'You asked for fewer interruptions' : 'You can undo this until you leave Settings'}
  changes={settings.map((s) => ({ id: s.id, title: s.title, before: s.from, after: s.to }))}
  defaultOpen
  actions={state === 'proposed'
    ? [{ label: 'Apply 3 changes', tone: 'primary', onSelect: apply }, { label: 'Discard', onSelect: discard }]
    : [{ label: 'Undo', onSelect: undo }]}
/>
<ListRow title="Email digest" subtitle={<AgentMark was="Every message" />} value="Daily at 8 AM" />`;

const NEEDS_CODE = `${IMPORT}

// A step only a person may take: its action asks in an AlertDialog before onSelect runs.
<AgentChanges
  title="The assistant wants to delete 2 drafts"
  state="needs-you"
  summary="Deleting can’t be undone, so it waits for you"
  changes={drafts}
  actions={[
    {
      label: 'Delete 2 drafts…', tone: 'critical', onSelect: deleteDrafts,
      confirm: { title: 'Delete 2 drafts?', description: 'You can’t undo this.', confirmLabel: 'Delete' },
    },
    { label: 'Keep them', onSelect: keep },
  ]}
/>`;

const MARKS_CODE = `import { AgentMark } from '@/components/lede/blocks/agent-changes';

// In a row's subtitle, or under a field: the old value, and who changed it ("the assistant" unless \`by\` says otherwise).
<ListRow title="Team sync" subtitle={<AgentMark was="Tue 10 AM" />} value="Wed 2 PM" />`;

const AGENTS_CODE = `import { AgentChanges, AgentGlyph, AgentMark } from '@/components/lede/blocks/agent-changes';

// Each agent's own icon in place of the spark. The words still name it: the title, \`by\` and the notice's text.
<AgentChanges icon={<CalendarIcon />} state="applied" title="3 invites answered by Scheduler" summary="Each one fits your working hours" changes={answers} />
<ListRow title="Team sync" subtitle={<AgentMark by="Scheduler" icon={<CalendarIcon />} was="Tue 10 AM" />} value="Wed 2 PM" />

// InboxFlow's notice takes a mark too, for an action an agent took through the flow's own callbacks.
<InboxFlow notice={{ id, text: 'The assistant archived 14 messages.', icon: <AgentGlyph />, action: { label: 'Undo', onSelect: undo } }} … />`;

/** A stand-in for a product's own agent icon. */
function CalendarIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <rect x="2" y="3" width="12" height="11" rx="2" />
      <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
    </svg>
  );
}

const STATES: [AgentChangesState, string, string][] = [
  ['proposed', '2 meetings to move, from the assistant', 'To clear Thursday afternoon'],
  ['needs-you', 'The assistant wants to cancel Friday’s standup', 'It sends a note to 6 people, so it waits for you'],
  ['applied', '2 meetings moved by the assistant', 'Thursday afternoon is clear'],
  ['undone', '2 meetings back where they were', 'Nothing changed'],
  ['discarded', '2 moves discarded', 'Nothing changed'],
];

const RULES: { rule: string; why: string }[] = [
  { rule: 'Lead with the count and the verb, then who: “14 archived by the assistant”.', why: 'The takeaway reads first, and the person decides from the title alone whether to open the list.' },
  { rule: 'Name the agent the way the product does, the same way every time.', why: 'One name lets a person tell its changes from their own and from other people’s.' },
  { rule: 'A change not yet made draws a dashed edge, and a made one a solid edge. The state is also a word.', why: 'Dashes read as a draft in every look, in high contrast and in forced colors, and the word carries the meaning for everyone else.' },
  { rule: 'Show a changed value as the old one struck through, then the new one.', why: 'The person judges the change without leaving the screen. A screen reader hears “was” and “now”.' },
  { rule: 'Offer Undo for as long as it’s true, and say how long in the summary.', why: 'Remove Undo once it can no longer put things back.' },
  { rule: 'What can’t be undone needs a person: an action with a confirm, which asks in an AlertDialog.', why: 'The agent proposes, and the person takes the step that sticks.' },
  { rule: 'Mark each row or field the agent changed with AgentMark until the person has seen it.', why: 'The mark stays at the point of use, so the change is found where it happened.' },
];

export function AgentActions() {
  return (
    <div className="ld-flow">
      <PageHeader title="Agent actions" back={{ href: '/blocks', label: 'Blocks' }} summary="How a screen shows what an agent did, proposes or needs a person for. AgentChanges holds each state, and AgentMark marks what changed." />
      <p className="docs-intro">
        An agent working in an app changes things a person didn’t click. AgentChanges says so in one line that opens to
        the list, with the state in words and the person’s next step beside it. Every look draws it, and it reads the same
        to an agent as to a person: a named region, a heading and buttons that say what they act on.
      </p>
      <ReferenceLinks items={['agent-changes']}>
        <div><Button variant="tinted" href="/agent-actions/demo">Try the demo: an assistant tidies Daybook</Button></div>
      </ReferenceLinks>

      <section aria-labelledby="aa-done" className="docs-section">
        <h2 id="aa-done" className="text-title-3">Done, with Undo</h2>
        <p className="docs-intro">The agent acted. The line says what it did, the list says to what, and Undo puts it back. When Undo takes its button away, focus moves to the title, which reads the new state.</p>
        <div className="docs-demo-col">
          <Live>
            <ArchivedDemo />
            <ListGroup title="Messages" headingLevel={3} summary="3 unread">
              <ListRow title="Venue for the offsite" subtitle="Hana Sato · Harbor Hall can take us on the 12th" value="9:41 AM" />
              <ListRow title="Invoice 2291" subtitle="Acme Supply · Due Friday, December 11" value="8:02 AM" />
              <ListRow title="Quarterly review" subtitle="Sam Rivera · Notes from Tuesday, and two decisions" value="Yesterday" />
            </ListGroup>
          </Live>
          <CodeExample label="Code for a change made, with Undo" language="tsx" code={DONE_CODE} />
        </div>
      </section>

      <section aria-labelledby="aa-proposed" className="docs-section">
        <h2 id="aa-proposed" className="text-title-3">Proposed, waiting to apply</h2>
        <p className="docs-intro">The agent staged changes and the person applies them. Once applied, each row it changed carries AgentMark with its old value.</p>
        <Live><SettingsDemo /></Live>
        <CodeExample label="Code for a proposal" language="tsx" code={PROPOSED_CODE} />
      </section>

      <section aria-labelledby="aa-needs" className="docs-section">
        <h2 id="aa-needs" className="text-title-3">Needs you</h2>
        <p className="docs-intro">A step the agent may propose and only a person may take, such as one that can’t be undone. Its action asks in an AlertDialog first.</p>
        <div className="docs-demo-col">
          <Live><DraftsDemo /></Live>
          <CodeExample label="Code for a step that needs a person" language="tsx" code={NEEDS_CODE} />
        </div>
      </section>

      <section aria-labelledby="aa-states" className="docs-section">
        <h2 id="aa-states" className="text-title-3">Every state</h2>
        <p className="docs-intro">Five states, one line each. Proposed and Needs you haven’t happened, so they draw a dashed edge. Undone and Discarded ended with nothing changed, so the spark goes gray.</p>
        <div className="docs-demo-col">
          {STATES.map(([state, title, summary]) => <AgentChanges key={state} state={state} title={title} summary={summary} changes={[]} />)}
        </div>
      </section>

      <section aria-labelledby="aa-marks" className="docs-section">
        <h2 id="aa-marks" className="text-title-3">Changed-by marks</h2>
        <p className="docs-intro">AgentMark sits where the change happened, in a row’s subtitle or under a field, with the old value, so nothing needs opening to judge it.</p>
        <div className="docs-demo-col">
          <Live>
            <ListGroup title="This week" headingLevel={3}>
              <ListRow title="Team sync" subtitle={<AgentMark was="Tue 10 AM" />} value="Wed 2 PM" />
              <ListRow title="Design review" subtitle="Room 4 · 6 people" value="Thu 11 AM" />
              <ListRow title="1:1 with Hana" subtitle={<AgentMark was="30 minutes" />} value="45 minutes" />
            </ListGroup>
          </Live>
          <CodeExample label="Code for a changed-by mark" language="tsx" code={MARKS_CODE} />
        </div>
      </section>

      <section aria-labelledby="aa-agents" className="docs-section">
        <h2 id="aa-agents" className="text-title-3">More than one agent</h2>
        <p className="docs-intro">A product with several agents gives each its own icon in place of the spark, and names it the same way every time. The icon is hidden from assistive tech, so the words carry who acted.</p>
        <div className="docs-demo-col">
          <Live>
            <AgentChanges icon={<CalendarIcon />} state="applied" title="3 invites answered by Scheduler" summary="Each one fits your working hours" changes={[]} />
            <ListGroup title="Next week" headingLevel={3}>
              <ListRow title="Team sync" subtitle={<AgentMark by="Scheduler" icon={<CalendarIcon />} was="Tue 10 AM" />} value="Wed 2 PM" />
              <ListRow title="Email digest" subtitle={<AgentMark was="Every message" />} value="Daily at 8 AM" />
            </ListGroup>
          </Live>
          <CodeExample label="Code for more than one agent" language="tsx" code={AGENTS_CODE} />
        </div>
      </section>

      <section aria-labelledby="aa-rules" className="docs-section">
        <h2 id="aa-rules" className="text-title-3">How to write and draw it</h2>
        <ul className="docs-rules">
          {RULES.map((r) => <li key={r.rule}><strong>{r.rule}</strong> {r.why}</li>)}
        </ul>
      </section>
    </div>
  );
}
