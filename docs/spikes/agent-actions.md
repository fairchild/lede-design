# Spike: how agent actions look

December 2026. What a Lede screen shows when an agent has changed something, proposes a change, or needs a person
before it can act. It follows item 5.4 of the UI SDK research: UI SDK records who made a change and can stage and undo
changes, but draws none of it.

## What it adds

- **AgentChanges** (`@lede/agent-changes`, experimental): a `<section>` named by its title, one line that opens to the
  list of changes. Five states: `proposed`, `needs-you`, `applied`, `undone`, `discarded`.
- **AgentMark**: a quiet mark in a row or field the agent changed, “Changed by the assistant, was Weekly”.
- **/agent-actions**: the three patterns working (done with Undo, proposed then applied, needs a person), every state at
  a glance, marks in rows and the copy rules. Linked from the Blocks page, not from the nav.

## Design decisions

- **The edge says whether it happened.** Proposed and needs-you draw a dashed `--input` outline; applied, undone and
  discarded draw the solid surface edge. Dashes survive every look, high contrast and forced colors, where a tint
  wouldn't. The state is also a word (`StatusText`), so the edge never carries it alone.
- **One mark for the agent.** A four-point spark on the avatar tint, the same in every state; gray once nothing changed.
  It reuses `primary 14% card` and `--ld-primary-on-tint`, so there are no new color tokens and no new contrast pairs.
- **Summary first.** The title is the takeaway, count and verb first, then who. The list is closed and
  `hidden="until-found"`, so find-in-page reaches it.
- **Values as a diff.** `before` struck through, `after` bold, read as “was … now …”.
- **A person takes the step that sticks.** An action with `confirm` asks in an AlertDialog. Focus lands on the title
  after a yes, back on the button after Cancel.
- **Focus.** An action that takes its own button away moves focus to the title in the same task, so the person hears
  the new state.

## Open questions

1. **InboxFlow.** The flow's notice (“Archived 2 messages. Undo”) is the natural home for “14 archived by the
   assistant”. Wiring AgentChanges in means the notice takes a `by` and a list, and keeps its sticky place and Undo
   focus rules. Not done here, because it changes a stable flow's API.
   Partly done (#184): the notice takes an `icon`, so an agent's action can carry the spark while its text names who
   acted. An `actor` on the flow's callbacks wasn't added: the flow calls them only for a person's press, and an
   agent's tool calls the app's own function, which already knows who acted.
2. **A history model.** UI SDK's `createHistory` records each change's source (person, agent or app). Lede could take a
   small `useAgentHistory()` that produces AgentChanges props, so apps don't hand-write state transitions.
3. **How long Undo lasts.** The docs say “for as long as it's true”; a flow may want a time or a navigation boundary.
4. **The agent's name and avatar.** Only AgentMark takes `by`; AgentChanges carries the agent in its title, and the
   spark is fixed. A product with several agents may want `by` and an `icon` on AgentChanges too.
   Done (#184): AgentChanges and AgentMark take `icon`. AgentChanges takes no `by`, since its title names who acted.
5. **Agent tools (item 5.5).** Flow callbacks exposed as tools would produce exactly these states, and the screen-use
   benchmark (5.3) can measure them.
6. **Slow actions.** Done: an `onSelect` that returns a Promise marks the block `aria-busy` and its actions
   `aria-disabled` until it settles, and a second press does nothing.
7. **Partial accept.** A proposal is all or nothing; applying some of three changes needs a checkbox per change.
8. **Markdown.** Done: /agent-actions builds as `agent-actions.md` and is in `llms.txt`, with code for each pattern.
