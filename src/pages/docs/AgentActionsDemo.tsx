import * as React from 'react';
import { flushSync } from 'react-dom';
import { PageHeader } from '@lede/blocks/page-header';
import { AgentChanges, AgentMark, type AgentChangesState } from '@lede/blocks/agent-changes';
import { ListGroup, ListRow } from '@lede/list';
import { Button } from '@lede/button';
import { RouterLink as Link } from '@/router-link';
import { NEWSLETTERS } from './AgentActions';

/*
 * A guided demo: a scripted assistant tidies a small Daybook, and each of its changes shows one of the states on the
 * Agent actions page. The person asks in the conversation and decides on the screen; the notes say why it looks so.
 */

const KEPT = [
  { id: 'k1', title: 'Venue for the offsite', subtitle: 'Hana Sato · Harbor Hall can take us on the 12th', value: '9:41 AM' },
  { id: 'k2', title: 'Invoice 2291', subtitle: 'Acme Supply · Due Friday, December 11', value: '8:02 AM' },
  { id: 'k3', title: 'Quarterly review', subtitle: 'Sam Rivera · Notes from Tuesday, and two decisions', value: 'Yesterday' },
];

const MEETINGS = [
  { id: 'sync', title: 'Team sync', subtitle: 'Room 2 · 8 people', from: 'Tue 10 AM', to: 'Wed 2 PM' },
  { id: 'review', title: 'Design review', subtitle: 'Room 4 · 6 people', from: 'Thu 11 AM', to: 'Thu 11 AM' },
  { id: 'hana', title: '1:1 with Hana', subtitle: 'Video call', from: '30 minutes', to: '45 minutes' },
];

const DRAFTS = [
  { id: 'd1', title: 'Re: Venue for the offsite', detail: 'Last edited Oct 2' },
  { id: 'd2', title: 'Untitled', detail: 'Empty · last edited Sep 14' },
  { id: 'd3', title: 'Notes for Thursday', detail: 'Last edited today' },
];

type Who = 'You' | 'Assistant';
interface Line { who: Who; text: string }
interface Step { ask: string; reply: string }

/** The person's three requests, in order, and what the assistant answers to each. */
const STEPS: Step[] = [
  { ask: 'Clean up my inbox: archive newsletters older than a week.', reply: 'I found 14. They’re above your inbox, ready to archive when you say so.' },
  { ask: 'Clear Tuesday morning, and give my 1:1 with Hana more time.', reply: 'Done: I moved Team sync to Wednesday and made the 1:1 45 minutes. You can undo it.' },
  { ask: 'Anything else I should tidy?', reply: 'Two drafts haven’t been touched in over two months. Deleting can’t be undone, so they wait for you.' },
];

interface Note { title: string; points: React.ReactNode[] }
const NOTES: Record<string, Note> = {
  start: {
    title: 'An assistant that works on the screen',
    points: [
      'Ask the assistant something with the button under the conversation. It answers there, and its changes show up on the screen where they happen.',
      'Each change is one AgentChanges block: one line that says what, how many and who, with the next step beside it.',
    ],
  },
  proposed: {
    title: 'Proposed: nothing has happened yet',
    points: [
      'A dashed edge means not yet made, and the word “Proposed” says it too, so the edge never carries it alone.',
      'The title leads with the count and the verb: “14 to archive, from the assistant”. Show changes opens the list, and find-in-page reaches it while closed.',
      'You take the step: Archive 14 or Discard.',
    ],
  },
  applied: {
    title: 'Done: the change is made, and Undo is right there',
    points: [
      'The edge turns solid and the word says Done. The title now says what happened, in the past tense.',
      'Undo stays for as long as it can put things back. Press it and focus moves to the title, which reads the new state.',
    ],
  },
  discarded: {
    title: 'Discarded: the proposal ended with nothing changed',
    points: ['The spark goes gray, so the line reads as a record, and nothing on the screen moved.'],
  },
  moved: {
    title: 'Done by the assistant, marked where it happened',
    points: [
      'The assistant acted without asking, because the change can be undone. The line above the calendar says so, with Undo.',
      'Each meeting it changed carries AgentMark in its row: “Changed by the assistant, was Tue 10 AM”. You judge a change without opening anything.',
    ],
  },
  undone: {
    title: 'Undone: the meetings are back as they were',
    points: ['The line stays as a record of what happened, the spark goes gray and the marks leave the rows.'],
  },
  'inbox-undone': {
    title: 'Undone: the 14 messages are back',
    points: ['The line stays as a record of what happened, and the spark goes gray. The newsletters are back in the inbox.'],
  },
  needs: {
    title: 'Needs you: a step only you can take',
    points: [
      'Deleting can’t be undone, so the assistant proposes it and waits. The state word is “Needs you”, in the caution color, and the edge is dashed.',
      'Delete 2 drafts asks once more in a dialog, with Cancel first. A yes moves focus to the title, which reads “2 drafts deleted, with your OK”.',
    ],
  },
  end: {
    title: 'What you saw',
    points: [
      'A block can be in five states: proposed, needs you, done, undone and discarded. It’s dashed until the change happens, then solid, and its spark goes gray when nothing changed. Start over and try Undo, Discard or Keep them to see the rest.',
      <>The rules for writing and drawing them are on <Link href="/agent-actions">Agent actions</Link>, and <code>npx shadcn@latest add @lede/agent-changes</code> installs the block.</>,
    ],
  },
};

export function AgentActionsDemo() {
  const [asked, setAsked] = React.useState(0);
  const [lines, setLines] = React.useState<Line[]>([]);
  const [inbox, setInbox] = React.useState<AgentChangesState | null>(null);
  const [calendar, setCalendar] = React.useState<AgentChangesState | null>(null);
  const [drafts, setDrafts] = React.useState<AgentChangesState | null>(null);
  const [note, setNote] = React.useState<keyof typeof NOTES>('start');
  const askRef = React.useRef<HTMLButtonElement>(null);
  const draftsRef = React.useRef<HTMLDivElement>(null);

  const ask = () => {
    const step = STEPS[asked];
    flushSync(() => {
      setLines((l) => [...l, { who: 'You', text: step.ask }, { who: 'Assistant', text: step.reply }]);
      setAsked(asked + 1);
      if (asked === 0) { setInbox('proposed'); setNote('proposed'); }
      if (asked === 1) { setCalendar('applied'); setNote('moved'); }
      if (asked === 2) { setDrafts('needs-you'); setNote('needs'); }
    });
    // The last request takes the button away, so focus moves to what it brought: the drafts waiting for the person.
    if (asked + 1 === STEPS.length) draftsRef.current?.querySelector<HTMLElement>('.ld-agent-title')?.focus();
  };
  const restart = () => {
    flushSync(() => { setAsked(0); setLines([]); setInbox(null); setCalendar(null); setDrafts(null); setNote('start'); });
    askRef.current?.focus();
  };

  const archived = inbox === 'applied';
  const moved = calendar === 'applied';
  const deleted = drafts === 'applied';
  const lesson = NOTES[note];

  return (
    <div className="ld-flow docs-agent-demo">
      <PageHeader
        title="Agent actions demo"
        back={{ href: '/agent-actions', label: 'Agent actions' }}
        summary="Ask a scripted assistant to tidy a small Daybook, and see how each change it proposes, makes or needs you for looks. The notes say why."
      />
      <div className="docs-agent-demo-grid">
        <div className="docs-agent-demo-side">
          <section aria-labelledby="demo-chat" className="docs-agent-chat">
            <h2 id="demo-chat" className="text-title-3">Conversation</h2>
            {/* A log, so each new line is read as it arrives. It's there from the start, so the first reply is read too. */}
            <div role="log" aria-label="Messages">
              <ol className="docs-agent-lines">
                {lines.map((l, i) => (
                  <li key={i} className={l.who === 'You' ? 'docs-agent-line docs-agent-line-you' : 'docs-agent-line'}>
                    <strong>{l.who}</strong> {l.text}
                  </li>
                ))}
              </ol>
            </div>
            {lines.length ? null : <p>The assistant can read and change this Daybook. Nothing has happened yet.</p>}
            {asked < STEPS.length ? (
              <Button ref={askRef} variant="tinted" block onClick={ask}>Ask: “{STEPS[asked].ask}”</Button>
            ) : drafts === 'needs-you' ? null : (
              <>
                <h3 className="docs-agent-end text-headline">That’s the whole demo</h3>
                <Button variant="gray" block onClick={restart}>Start the demo over</Button>
              </>
            )}
          </section>
          <section aria-labelledby="demo-notes" className="docs-agent-notes">
            <h2 id="demo-notes" className="text-title-3">What you’re seeing</h2>
            <h3 className="text-headline">{lesson.title}</h3>
            <ul className="docs-rules">{lesson.points.map((p, i) => <li key={i}>{p}</li>)}</ul>
          </section>
        </div>

        <section aria-labelledby="demo-screen" className="docs-agent-screen">
          <h2 id="demo-screen" className="text-title-3">Daybook</h2>
          <div className="docs-demo-col">
            {inbox ? (
              <AgentChanges
                title={{ proposed: '14 to archive, from the assistant', 'needs-you': '', applied: '14 archived by the assistant', undone: '14 messages back in the Inbox', discarded: 'Archiving 14 discarded' }[inbox]}
                state={inbox}
                summary={inbox === 'proposed' ? 'Newsletters older than a week' : inbox === 'applied' ? 'You can undo this while you’re here' : 'Nothing changed'}
                changes={NEWSLETTERS}
                actions={
                  inbox === 'proposed' ? [
                    { label: 'Archive 14', tone: 'primary', onSelect: () => { setInbox('applied'); setNote('applied'); } },
                    { label: 'Discard', onSelect: () => { setInbox('discarded'); setNote('discarded'); } },
                  ] : inbox === 'applied' ? [{ label: 'Undo', onSelect: () => { setInbox('undone'); setNote('inbox-undone'); } }] : []
                }
              />
            ) : null}
            <ListGroup title="Inbox" headingLevel={3} summary={`${archived ? KEPT.length : KEPT.length + NEWSLETTERS.length} messages`}>
              {KEPT.map((m) => <ListRow key={m.id} title={m.title} subtitle={m.subtitle} value={m.value} />)}
              {archived ? null : NEWSLETTERS.slice(0, 3).map((m) => <ListRow key={m.id} title={m.title} subtitle={m.detail} />)}
              {archived ? null : <ListRow title={`${NEWSLETTERS.length - 3} more newsletters`} />}
            </ListGroup>

            {calendar ? (
              <AgentChanges
                title={calendar === 'applied' ? '2 meetings changed by the assistant' : '2 meetings back as they were'}
                state={calendar}
                summary={calendar === 'applied' ? 'Tuesday morning is clear' : 'Nothing changed'}
                changes={MEETINGS.filter((m) => m.from !== m.to).map((m) => ({ id: m.id, title: m.title, before: m.from, after: m.to }))}
                actions={calendar === 'applied' ? [{ label: 'Undo', onSelect: () => { setCalendar('undone'); setNote('undone'); } }] : []}
              />
            ) : null}
            <ListGroup title="This week" headingLevel={3}>
              {MEETINGS.map((m) => (
                <ListRow
                  key={m.id}
                  title={m.title}
                  subtitle={moved && m.from !== m.to ? <AgentMark was={m.from} /> : m.subtitle}
                  value={moved ? m.to : m.from}
                />
              ))}
            </ListGroup>

            <div ref={draftsRef} className="docs-agent-slot">{drafts ? (
              <AgentChanges
                title={{ proposed: '', 'needs-you': 'The assistant wants to delete 2 drafts', applied: '2 drafts deleted, with your OK', undone: '', discarded: '2 drafts kept' }[drafts]}
                state={drafts}
                summary={drafts === 'needs-you' ? 'Deleting can’t be undone, so it waits for you' : undefined}
                changes={DRAFTS.slice(0, 2)}
                actions={drafts === 'needs-you' ? [
                  {
                    label: 'Delete 2 drafts…', tone: 'critical', onSelect: () => { setDrafts('applied'); setNote('end'); },
                    confirm: { title: 'Delete 2 drafts?', description: 'Neither has been touched in over two months. You can’t undo this.', confirmLabel: 'Delete' },
                  },
                  { label: 'Keep them', onSelect: () => { setDrafts('discarded'); setNote('end'); } },
                ] : []}
              />
            ) : null}</div>
            <ListGroup title="Drafts" headingLevel={3}>
              {(deleted ? DRAFTS.slice(2) : DRAFTS).map((d) => <ListRow key={d.id} title={d.title} subtitle={d.detail} />)}
            </ListGroup>
          </div>
        </section>
      </div>
    </div>
  );
}
