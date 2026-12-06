// The words every run gets: a short system prompt, then the task between the same rules and the same tool list. They
// follow UI SDK's agent benchmark (vercel-labs/ui, benchmarks/agent/harness/task.mjs) closely, so its published
// browser-tool numbers are fair context, though its task and screen differ.
export const system =
  "You operate a web app for the user through one command, run with the Bash tool. Do what the user's message asks and follow its rules exactly.";

const browserTools = (command) => `Tools (browser tools):
- snapshot: the page's accessibility tree, with a ref like [ref=e10] on each element.
- click <ref>: clicks that element. Returns the new snapshot.
- type <ref> <text>: fills a text field with the text, replacing what's there. Quote text with spaces. Returns the new snapshot.
- press <key>: presses a key on whatever has focus, like Enter, Escape, ArrowDown, Home, End or Tab. Returns the new snapshot.
- done: finish.

Example: ${command} click e10`;

/** @param {{ task: string, command: string }} options `command` is the tool command up to the tool's name. */
export const prompt = ({ task, command }) => `You are an agent operating a web app that is already open in a browser. Your job is a normal user task in that app.

Task:
${task.trim()}

Rules:
- Your only way to see or act on the app is this command, run with Bash: ${command} <tool> [args...]
- Do not read, search, list or change any files, do not run any other command, and do not look at source code. Only that one command, one tool per Bash call.
- Check that everything really has the right value before you finish.
- When the task is done, or you give up, run the tool \`done\` exactly once.
- Your final message: succeeded or not, the answer to any question in the task, the number of tool calls you made, and anything that went wrong or was hard. Keep it under 120 words.

${browserTools(command)}`;
