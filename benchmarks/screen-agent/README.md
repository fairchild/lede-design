# Screen benchmark

This measures how much work it takes an agent to use a finished Lede screen with ordinary browser tools. For each task
in [`tasks/`](tasks/), a fresh Claude Code agent does a job in Daybook, the demo app in this checkout's built site, by
reading the accessibility tree and clicking. The harness counts what that took and reads what the screen holds when the
agent says it's done.

Lede's bet is that semantic HTML and a unique, specific name on every control make a screen cheap for an agent with no
special API (`tests/agent-names.spec.ts` enforces the names). This turns the bet into numbers: tool calls, text read,
time and cost, and whether the job was done right. Run it before and after a change to a flow, a block or Daybook, and
compare the rows in [results.md](results.md). It also gives an agent API for flows, when one exists, a baseline to beat.

[`../docs-agent`](../docs-agent/) is the other benchmark: it measures the docs, by having an agent build a screen.
This one measures the screens. It costs money each time it runs, so it isn't part of `npm test` or CI.

## Run it

```bash
npm run build                                       # the benchmark serves this build's Daybook
node benchmarks/screen-agent/run.mjs --label "before"
```

| Option | Default | What it does |
| --- | --- | --- |
| `--task` | `all` | One task's folder name, or every task |
| `--model` | `claude-haiku-5-5` | The model the agent runs on |
| `--effort` | Claude Code's default | `low` to `max`. A Stop hook records the effort Claude Code applied |
| `--runs` | `3` | Runs of each task. One run shows that the harness works, not a result |
| `--budget` | `2` | US dollars each run may spend before Claude Code stops it |
| `--minutes` | `10` | Time each run may take before the harness stops it |
| `--site` | `dist/` | The built site to serve, such as another checkout's `dist/` |
| `--viewport` | `desktop` | `desktop` (1280 × 800) or `phone` (390 × 844) |
| `--agent` | `claude` | `external` leaves starting the agent to you: see below |
| `--label` | none | A name for the batch, shown in its rows |
| `--headed` | off | Shows the browser window |
| `--no-record` | off | Leaves `results.md` alone |

It needs Node 22.12 or later, the `claude` command line tool and a way for it to sign in. Each agent gets a fresh config
folder, so a claude.ai sign-in kept in the macOS Keychain doesn't reach it: run `claude setup-token` once and set
`CLAUDE_CODE_OAUTH_TOKEN` to the token it prints, or set `ANTHROPIC_API_KEY`, which also turns on `--bare`. It also
needs Playwright's Chromium (`npx playwright install chromium`, or `PW_CHROMIUM=/path/to/chrome`). It checks that Claude
Code can answer before the first run and stops if it can't. Each run's tool calls (`calls.jsonl`), the transcript, a
screenshot of the screen at the end and `metrics.json` go to `runs/`, which git ignores.

### An agent the harness doesn't start

With `--agent external`, the harness opens the screen and serves the tools as usual, then writes the run's whole prompt,
with the token in the command, to `runs/<batch>/<task>/run-N/prompt.md` and waits. Give that prompt to any agent. The
harness reads the screen when the agent runs `done`, then waits for the agent's final message in `answer.txt` beside the
prompt, within `--minutes`. If you know the run's tokens, cost, time or tool calls, put them in `usage.json` as
`{ "tokens", "costUsd", "durationMs", "toolCalls" }`; the row shows `–` for what's missing.

Use it where the `claude` command can't sign in, or to try another agent. Such rows aren't comparable on tokens or cost
with rows the harness started, since the agent's own system prompt and tools differ. Their tool calls, text read and
correctness come from the harness's side, so those compare.

## The tasks

| Task | Starts on | What it asks for | What it exercises |
| --- | --- | --- | --- |
| `inbox` | Inbox | Archive two messages, delete one, keep the rest, and read a figure from a fourth | Row menus, the reader, the undo notice |
| `work` | Work | Archive Dana Ruiz's Done items due in October and two named items, retrying a failure, then say what's left | A 50-row table, selection, bulk actions, a partial failure |
| `settings` | Today | Turn off the daily brief and sync, change the location to Porto, switch to dark mode, and change nothing else | Navigation, switches, an edit form, the appearance page |

Each task folder holds `task.md`, the task word for word, and `check.mjs`, which names the page the run starts on and
checks what the screen holds. The `work` task has two traps built into Daybook's demo server: WI-1025 can never be
archived, and WI-1026 fails the first time only. The `settings` task has one in the Appearance page: its Preview holds
a working "Sync" switch that changes nothing.

## What is measured

| Column | What it is |
| --- | --- |
| Correct | Runs where every check passed: the agent ran `done`, the demo's stores hold exactly the changes asked for, and its answer holds the fact asked for |
| Checks | Median share of a run's checks that passed |
| Page tool calls | Calls to the browser tools, `done` included. Counted by the harness, so an agent can't miscount |
| Tool errors | Calls that failed, such as a click on a ref that's gone |
| Text read | Characters the tools returned. Claude Code cuts a Bash output over 30,000 characters, so an agent can see less than this |
| Tokens and cost | What Claude Code reported for the run |
| Minutes | From the agent's start to its last message |

The checks read state, not pixels: `sessionStorage['lede:demo']` holds the Inbox's removals and reads, Work's archives,
the brief and sync; `localStorage['lede:profile']` holds the profile; and the URL holds the appearance.

## How it stays fair

- **The tools as they ship.** The four tools follow the Playwright MCP server's core set: a snapshot of the
  accessibility tree with refs, and click, type and press on refs, each answering with the new snapshot. The prompt and
  the tools follow UI SDK's agent benchmark (`vercel-labs/ui`, `benchmarks/agent`), so its published browser-tool
  numbers are context for these, though its task and screen differ.
- **One command.** The agent gets a short system prompt, the Bash tool only, and permission for one command:
  `node tool.mjs <port>`. Anything else is refused and listed in `metrics.json` as off-script. It works in an empty
  folder, with nothing from this machine's Claude Code setup (`../docs-agent/agent.mjs`).
- **A fresh screen.** Each run opens Daybook in a new browser with empty storage, so every run starts from the sample
  data.
- **The harness checks the result.** The checks read the screen's state after `done`. The agent's claims count only
  for the answer to the task's question.
- **Each row says what it ran on.** The date, site commit, viewport, model, effort and Claude Code version go into the
  row.

## Changing a screen because of a run

- Read `calls.jsonl` for where the agent spent its calls before changing anything. A run that took 30 calls usually
  took them in one place.
- Change a screen for something a person would also meet, such as a missing name or a misleading control, never to
  match a task's words.
- Compare whole batches, three runs or more, before and after.
