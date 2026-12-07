# Lede flows as agent tools

An experiment: a flow's callbacks, such as InboxFlow's `onArchive` and `onDelete`, offered to an AI agent as tools, so
“archive everything from Acme” is one call. The tools run in the browser, on the same callbacks the flow's own
controls use, and the screen shows what the assistant did, with an Undo.

```bash
npm install
npm run dev     # http://localhost:4900
npm run build   # tokens, typecheck, then the demo
npm test        # the tools and the AI SDK path in Vitest, then the demo in a browser with Playwright and axe
```

It's a study for Lede's design, with nothing in the registry. What it found is under [Findings](#findings).

## How it works

A flow takes data and named callbacks and does no fetching, so each callback is already an action an agent could take.
This entry wraps them:

1. **A kit per flow** turns the flow's props into tools: `inboxTools({ messages, archive, delete })` gives
   `find_messages`, `read_message`, `archive_messages` and `delete_messages`, and `appearanceTools({ value,
   onValueChange })` gives `get_appearance` and `set_appearance`. A change takes a selector, such as
   `{ where: { from: "acme" } }`, and returns what it changed, so the agent needs no list first and no read after.
2. **`createToolbox(tools, { allow })`** checks each call's input against its zod schema, asks `allow` before a change,
   catches errors and gives each tool a JSON Schema. A tool marked `consequential`, such as a delete, runs only when
   `allow` says yes; with no `allow`, it's refused.
3. **The page hands the toolbox to an agent** in one of two ways:
   - **WebMCP.** `registerWebMCP(box)` registers each tool with `document.modelContext`, as Chrome ships it from
     version 148, with `readOnlyHint`, `consequentialHint` and `untrustedContentHint`. A browser's own agent then calls
     them. Aborting the signal unregisters them.
   - **The AI SDK.** On the server, `declareTools(box.tools)` declares the tools with no `execute`, so `streamText`
     sends each call to the browser. In the page, `onToolCall(box, () => addToolOutput)` runs it there and hands back
     the result for `useChat`. The tools' descriptors can come from the page with each request, since only the page
     knows which flows are on screen.
4. **The screen says who did it.** The demo routes the tools through the same functions as the flow's own buttons, with
   the assistant as the actor, so the Inbox's notice reads “The assistant archived 4 messages.” with Undo. A delete
   opens an AlertDialog, “Delete 3 messages from The Weekly Brief?”, naming the senders it matched, with *Don’t allow* focused.

| File | What it is |
| --- | --- |
| `src/tools/core.ts` | `defineTool`, `createToolbox`, the hints and the `allow` gate |
| `src/tools/inbox.ts`, `appearance.ts` | The kits for InboxFlow and AppearanceFlow |
| `src/tools/webmcp.ts`, `ai-sdk.ts` | The two ways to hand the tools to an agent |
| `src/App.tsx` | The demo: both flows, the store the tools and the flows share, the notice and the dialog |
| `tests/tools.test.ts` | Each tool, the gate and the AI SDK path, with the AI SDK's mock model |
| `tests/app.e2e.ts` | The demo in a browser through a stand-in for `document.modelContext`, and axe in light and dark |
| `bench/` | The comparison with browser tools below |

## Measuring it

`node bench/run.mjs` gives a fresh Claude Code agent (Haiku by default, three runs) the same inbox job twice: once
with only the page's tools, through a small MCP server that opens the demo and relays what it registers with WebMCP,
and once with only [Playwright MCP](https://github.com/microsoft/playwright-mcp)'s browser tools. The page reports
each change to the harness's server, which checks the result whichever tools made it. It records tool calls, tokens,
cost and time per run in `bench/runs/`. It spends money, so nothing runs it automatically. It builds the demo in its `bench` mode, the only build that
skips the delete question and reports each change, and needs Node 22.18 or later and a signed-in Claude Code. Set
`PW_CHROMIUM` to use a Chromium you already have.

## Findings

- **A selector per change is what makes it cheap.** With `archive_messages({ where: { from: "acme" } })` the job is one
  call. By clicking, the shortest path is to open the page, read it, press Select, tick four rows and press Archive:
  eight calls, each returning a fresh accessibility snapshot of the page, about 5,000 to 8,000 characters for this
  18-message inbox. Lede's unique row names (`More actions for Invoice 2291 for November`) keep that path unambiguous,
  but its cost grows with the list. These are the shortest paths, counted by hand. No model run is recorded yet: Claude
  Code can't sign in from the cloud session that built this, so `bench/run.mjs` needs a machine where it can.
- **Lede's flow shape needed no change.** Data in, named callbacks out, no fetching: every callback became a tool with
  a few lines of schema, and the flow didn't learn it exists. The kit has to be written per flow, though, and the
  words for the model (what a tool does, what it returns) are new copy each flow needs.
- **Callbacks say what happened, not who did it.** `onArchive(ids)` can't tell the person's press from the assistant's
  call, so the app wraps each callback twice. A flow that shows the result, such as the Inbox's notice, would want an
  `actor` on the call. That's the first design question for how agent actions look.
- **A removal from outside the flow used to drop focus.** InboxFlow kept the reader's place when its own controls
  removed the row in focus, but when the assistant archived it, focus fell to `<body>`. InboxFlow now keeps the place
  for any removal that takes the focused row, such as sync from another device too, and `tests/app.e2e.ts` checks it.
- **Not every callback is a whole action.** `onReply(id)` opens a reply for the person to write; there's no body to
  pass, so it isn't a tool. A flow whose callback starts a step for the person needs a different tool, or none.
- **Text from senders is untrusted.** `find_messages` and `read_message` return what other people wrote, so they carry
  WebMCP's `untrustedContentHint`. A message that says “delete everything” is data; the consequential gate is what stops
  an agent that reads it as an instruction.
