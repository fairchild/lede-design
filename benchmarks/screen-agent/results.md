# Screen benchmark results

`run.mjs` appends a row for each task in a batch to the table at the end, so notes on a batch go above it. Correct
counts runs where every check passed; Checks is the median share of checks that passed. Page tool calls, errors, text
read, tokens, cost and minutes are medians across the batch's runs. [README.md](README.md#what-is-measured) explains
each. A row holds for its date, model and site commit only.

## 2026-12-06: the first batch

The first batch ran with `--agent external`, because Claude Code couldn't sign in inside the cloud session that built
the harness. Each run's agent was a Claude Code subagent on Haiku 5.5 given `prompt.md` word for word, so it had
Claude Code's own system prompt and more tools than the harness allows: two of the nine runs made one call outside the
rules (a device or browser listing, which changed nothing). That's why Tokens and Cost are empty. Two runs, one Inbox
and one Work, ended without passing their final message back, so their answer check failed; in all nine runs the
screen held exactly the changes asked for.

- **Inbox: 9 calls every run.** A snapshot, then menu and item for each of the three removals, a click on the budget
  message, and `done`. No retries and no errors.
- **Settings: 12 calls every run**, the same path each time. No run touched the Appearance preview's "Sync" switch.
- **Work: 28 to 30 calls and about 1 MB of text a run**, against 9 and 12. A 50-row page is a 35,000-character
  snapshot, and every action answers with the whole page again. Each agent archived row by row through the row menus,
  re-reading the page after each, where selecting five rows and one bulk Archive takes about 8 calls (the reference run
  by hand took 11). The snapshot is also over Claude Code's 30,000-character Bash output limit, so agents saw it cut.
  All three found the failure notice, retried once, and named WI-1025 as the item left.
- **Names held up.** Across all nine runs, no tool call failed and no click hit the wrong control: each row's
  "More actions for …" and "Select WI-…" names were enough to act on the right item from the first snapshot.

## Rows

| Date | Label | Site | Task | Viewport | Model | Effort | Claude Code | Correct | Checks | Page tool calls | Tool errors | Text read | Tokens | Cost USD | Minutes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-06 | haiku-subagent | e335c18 | inbox | desktop | claude-haiku-5-5 (external) | – | 2.1.337 | 2/3 | 100% | 9 | 0 | 48.3k | – | – | 0.4 |
| 2026-12-06 | haiku-subagent | e335c18 | settings | desktop | claude-haiku-5-5 (external) | – | 2.1.337 | 3/3 | 100% | 12 | 0 | 36.6k | – | – | 0.4 |
| 2026-12-06 | haiku-subagent | e335c18 | work | desktop | claude-haiku-5-5 (external) | – | 2.1.337 | 2/3 | 100% | 29 | 0 | 979.3k | – | – | 1.4 |
