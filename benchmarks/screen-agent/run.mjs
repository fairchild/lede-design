#!/usr/bin/env node
// Runs the screen benchmark: for each task in tasks/, a fresh Claude Code agent does a job in Daybook, the demo app in
// this checkout's built site, with browser tools only, and the harness reads what the screen holds when it's done.
// README.md says what it measures and how it stays fair.
//
//   npm run build && node benchmarks/screen-agent/run.mjs --label "before"
//
// Options: --task (all, or one name from tasks/), --model (claude-haiku-5-5), --effort (Claude Code's default; the
// effort applied is recorded either way), --runs per task (3), --budget USD per run (2), --minutes per run (10),
// --site (a built site, dist/ by default), --viewport (desktop or phone), --agent (claude, or external: see README),
// --label, --headed, --no-record.
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isolatedArgs, isolatedEnv } from '../docs-agent/agent.mjs';
import { serve } from '../docs-agent/docs-server.mjs';
import { openScreen } from './browser.mjs';
import { prompt, system } from './prompt.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const toolPath = join(here, 'tool.mjs');
const VIEWPORTS = { desktop: { width: 1280, height: 800 }, phone: { width: 390, height: 844 } };

const { values: args } = parseArgs({
  options: {
    task: { type: 'string', default: 'all' },
    model: { type: 'string', default: 'claude-haiku-5-5' },
    effort: { type: 'string' },
    runs: { type: 'string', default: '3' },
    budget: { type: 'string', default: '2' },
    minutes: { type: 'string', default: '10' },
    site: { type: 'string', default: join(repo, 'dist') },
    viewport: { type: 'string', default: 'desktop' },
    agent: { type: 'string', default: 'claude' },
    label: { type: 'string', default: '' },
    headed: { type: 'boolean', default: false },
    'no-record': { type: 'boolean', default: false },
  },
});

const siteRoot = resolve(args.site);
if (!existsSync(join(siteRoot, 'index.html'))) {
  console.error(`No index.html in ${siteRoot}. Run \`npm run build\` first: the benchmark serves that build's Daybook.`);
  process.exit(1);
}
const viewport = VIEWPORTS[args.viewport];
if (!viewport) {
  console.error(`--viewport is one of ${Object.keys(VIEWPORTS).join(', ')}.`);
  process.exit(1);
}

if (!['claude', 'external'].includes(args.agent)) {
  console.error('--agent is claude or external.');
  process.exit(1);
}

const sh = (cmd, cmdArgs, cwd) => {
  const run = spawnSync(cmd, cmdArgs, { cwd, encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`${cmd} ${cmdArgs.join(' ')} failed:\n${run.stdout}${run.stderr}`);
  return run.stdout.trim();
};

const taskNames = args.task === 'all' ? readdirSync(join(here, 'tasks')).filter((name) => existsSync(join(here, 'tasks', name, 'task.md'))).sort() : [args.task];
const tasks = await Promise.all(
  taskNames.map(async (name) => {
    const dir = join(here, 'tasks', name);
    const module = await import(pathToFileURL(join(dir, 'check.mjs')).href);
    return { name, module, text: readFileSync(join(dir, 'task.md'), 'utf8') };
  }),
);

// The Site column names the checkout that built the site served, which `--site` can point at.
const siteRepo = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: siteRoot, encoding: 'utf8' }).stdout?.trim();
const siteCommit = siteRepo ? sh('git', ['rev-parse', '--short', 'HEAD'], siteRepo) : 'unknown';
const siteDirty = siteRepo ? sh('git', ['status', '--porcelain', '--', 'registry', 'src'], siteRepo) !== '' : false;
const claudeVersion = args.agent === 'claude' ? sh('claude', ['--version'], repo).split(' ')[0] : 'external';
// A Claude Code that can't sign in would record every run as a failure, so it stops here instead.
if (args.agent === 'claude') {
  const env = isolatedEnv();
  const check = spawnSync('claude', ['-p', 'Reply with ok.', '--model', args.model, '--output-format', 'json', '--tools', '', ...isolatedArgs(env)], { cwd: tmpdir(), env, encoding: 'utf8' });
  rmSync(env.CLAUDE_CONFIG_DIR, { recursive: true, force: true });
  let reply;
  try {
    reply = JSON.parse(check.stdout);
  } catch {}
  if (!reply || reply.is_error) {
    console.error(`Claude Code can't run here: ${reply?.result ?? check.stderr ?? check.stdout}\nEach agent gets a fresh config folder, so a claude.ai sign-in kept in the macOS Keychain doesn't reach it. Set CLAUDE_CODE_OAUTH_TOKEN (from \`claude setup-token\`) or ANTHROPIC_API_KEY, or drive the runs with --agent external (README.md).`);
    process.exit(1);
  }
}
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const outDir = join(here, 'runs', `${stamp}${args.label ? `-${args.label.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}` : ''}`);
mkdirSync(outDir, { recursive: true });

/** Claude Code's stream-json events: the agent's Bash commands, its last message and the result's usage and cost. */
function readTranscript(text, command) {
  const commands = [];
  const results = [];
  for (const line of text.split('\n')) {
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }
    if (event.type === 'assistant') {
      for (const block of event.message?.content ?? []) if (block.type === 'tool_use') commands.push(block.name === 'Bash' ? String(block.input?.command ?? '') : block.name);
    } else if (event.type === 'result') {
      results.push(event);
    }
  }
  const result = results.at(-1);
  const sum = (pick) => results.reduce((total, r) => total + (pick(r) ?? 0), 0);
  const usage = {
    input: sum((r) => r.usage?.input_tokens),
    cacheRead: sum((r) => r.usage?.cache_read_input_tokens),
    cacheWrite: sum((r) => r.usage?.cache_creation_input_tokens),
    output: sum((r) => r.usage?.output_tokens),
  };
  return {
    toolCalls: commands.length,
    // Anything but the one command was refused by --allowedTools, and counts against the run's fairness, not its score.
    offScript: commands.filter((c) => !c.startsWith(command)),
    denied: sum((r) => r.permission_denials?.length),
    finished: result ? !result.is_error : false,
    stop: result?.subtype ?? 'no result',
    answer: result?.result ?? '',
    costUsd: result?.total_cost_usd ?? null,
    durationMs: result ? sum((r) => r.duration_ms) : null,
    usage,
    tokens: usage.input + usage.cacheRead + usage.cacheWrite + usage.output,
  };
}

/** One agent run of one task, start to finish. */
async function runOnce(task, n, site) {
  const runDir = join(outDir, task.name, `run-${n}`);
  mkdirSync(runDir, { recursive: true });
  const token = randomUUID();
  const screen = await openScreen({ url: `${site.url}${task.module.start}`, token, callsFile: join(runDir, 'calls.jsonl'), viewport, headed: args.headed });
  const { port } = screen;
  const command = `node ${toolPath} ${port}`;
  if (args.agent === 'external') return finish(task, n, runDir, screen, await external(task, runDir, screen, token, port));

  // A fresh agent with nothing from this machine's Claude Code setup, one tool, and that tool held to one command, in
  // an empty folder.
  const env = { ...isolatedEnv(), SCREEN_BENCH_TOKEN: token };
  const cwd = mkdtempSync(join(tmpdir(), 'lede-screen-'));
  const effortLog = join(runDir, 'effort.jsonl');
  const settings = JSON.stringify({ hooks: { Stop: [{ hooks: [{ type: 'command', command: `{ cat; echo; } >> '${effortLog}'` }] }] } });
  const claudeArgs = [
    '-p', prompt({ task: task.text, command }),
    '--system-prompt', system,
    '--model', args.model,
    ...(args.effort ? ['--effort', args.effort] : []),
    '--output-format', 'stream-json', '--verbose',
    '--tools', 'Bash',
    '--allowedTools', `Bash(${command}:*)`,
    '--settings', settings,
    '--max-budget-usd', args.budget,
    ...isolatedArgs(env),
  ];

  console.log(`${task.name} run ${n}: agent working, tools on port ${port}`);
  const transcript = [];
  const exit = await new Promise((done) => {
    const child = spawn('claude', claudeArgs, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
    const timer = setTimeout(() => child.kill('SIGTERM'), Number(args.minutes) * 60_000);
    child.stdout.on('data', (chunk) => transcript.push(chunk));
    child.stderr.on('data', (chunk) => process.stderr.write(chunk));
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      done(signal ? `killed (${signal})` : code);
    });
  });
  const transcriptText = Buffer.concat(transcript).toString('utf8');
  writeFileSync(join(runDir, 'transcript.jsonl'), transcriptText);
  await screen.page.screenshot({ path: join(runDir, 'end.png') }).catch(() => {});
  await screen.close();
  rmSync(cwd, { recursive: true, force: true });
  rmSync(env.CLAUDE_CONFIG_DIR, { recursive: true, force: true });

  const agent = readTranscript(transcriptText, command);
  let applied = [];
  try {
    applied = readFileSync(effortLog, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line).effort?.level ?? 'unknown');
  } catch {}
  return finish(task, n, runDir, screen, { exit, agent, effort: { requested: args.effort ?? 'default', applied: [...new Set(applied)] } });
}

/**
 * An agent the harness doesn't start: it gets the prompt from `prompt.md`, with the token in the command, and the
 * harness waits for its `done`, then for its final message in `answer.txt`, within --minutes. Tokens and cost are
 * whatever the caller writes to `usage.json` ({ tokens, costUsd, durationMs, toolCalls }), and stay empty otherwise.
 */
async function external(task, runDir, screen, token, port) {
  const command = `SCREEN_BENCH_TOKEN=${token} node ${toolPath} ${port}`;
  writeFileSync(join(runDir, 'prompt.md'), `${system}\n\n${prompt({ task: task.text, command })}\n`);
  console.log(`${task.name}: waiting for an agent. Prompt: ${join(runDir, 'prompt.md')}`);
  const until = Date.now() + Number(args.minutes) * 60_000;
  const answerFile = join(runDir, 'answer.txt');
  while (Date.now() < until && !(screen.stats.done && existsSync(answerFile))) await new Promise((done) => setTimeout(done, 1000));
  await screen.page.screenshot({ path: join(runDir, 'end.png') }).catch(() => {});
  await screen.close();
  let usage = {};
  try {
    usage = JSON.parse(readFileSync(join(runDir, 'usage.json'), 'utf8'));
  } catch {}
  const answer = existsSync(answerFile) ? readFileSync(answerFile, 'utf8') : '';
  const agent = { toolCalls: usage.toolCalls ?? null, offScript: [], denied: 0, finished: Boolean(answer), stop: 'external', answer, costUsd: usage.costUsd ?? null, durationMs: usage.durationMs ?? null, usage: {}, tokens: usage.tokens ?? null };
  return { exit: 'external', agent, effort: { requested: 'external', applied: [] } };
}

/** Checks what the screen holds and writes the run's metrics. */
function finish(task, n, runDir, screen, { exit, agent, effort }) {
  // A run that never said done is read as it stands, and fails the "said done" check.
  const state = screen.stats.state ?? { url: '', demo: null, profile: null };
  const checks = [{ name: 'Said done', pass: screen.stats.done }, ...task.module.check({ state, answer: agent.answer })];
  const correct = checks.every((c) => c.pass);

  const metrics = {
    task: task.name, run: n, exit, viewport: args.viewport, effort, correct,
    score: checks.filter((c) => c.pass).length / checks.length,
    checks, page: { ...screen.stats }, agent, state,
  };
  writeFileSync(join(runDir, 'metrics.json'), `${JSON.stringify(metrics, null, 2)}\n`);
  const failed = checks.filter((c) => !c.pass).map((c) => c.name);
  console.log(`${task.name} run ${n}: ${correct ? 'correct' : `not correct; failing: ${failed.join('; ')}`}; ${screen.stats.calls} page tool calls, $${agent.costUsd?.toFixed(3) ?? '?'}`);
  return metrics;
}

const median = (values) => {
  const known = values.filter((v) => typeof v === 'number').sort((a, b) => a - b);
  if (!known.length) return null;
  const mid = Math.floor(known.length / 2);
  return known.length % 2 ? known[mid] : (known[mid - 1] + known[mid]) / 2;
};
const kilo = (v) => (v == null ? '–' : `${(v / 1000).toFixed(1)}k`);
const fmt = (v, digits = 0) => (v == null || Number.isNaN(v) ? '–' : v.toFixed(digits));

const site = await serve({ root: siteRoot, rewriteOrigin: false });
const rows = [];
const all = [];
try {
  for (const task of tasks) {
    const results = [];
    for (let n = 1; n <= Number(args.runs); n++) results.push(await runOnce(task, n, site));
    all.push(...results);
    const m = (pick) => median(results.map(pick));
    const applied = [...new Set(results.flatMap((r) => r.effort.applied))].join('/') || '?';
    const requested = args.effort ?? 'default';
    const cells = [
      new Date().toISOString().slice(0, 10),
      args.label || '–',
      `${siteCommit}${siteDirty ? '+dirty' : ''}`,
      task.name,
      args.viewport,
      args.agent === 'external' ? `${args.model} (external)` : args.model,
      args.agent === 'external' ? '–' : applied === requested ? applied : `${applied} (asked ${requested})`,
      claudeVersion,
      `${results.filter((r) => r.correct).length}/${results.length}`,
      `${Math.round(m((r) => r.score) * 100)}%`,
      fmt(m((r) => r.page.calls)),
      fmt(m((r) => r.page.errors)),
      kilo(m((r) => r.page.chars)),
      kilo(m((r) => r.agent.tokens)),
      fmt(m((r) => r.agent.costUsd), 3),
      fmt(m((r) => (r.agent.durationMs == null ? null : r.agent.durationMs / 60_000)), 1),
    ];
    rows.push(`| ${cells.join(' | ')} |`);
  }
} finally {
  await site.close();
}

// Which checks failed across the batch, most often first.
const failures = {};
for (const r of all) for (const c of r.checks) if (!c.pass) failures[`${r.task}: ${c.name}`] = (failures[`${r.task}: ${c.name}`] ?? 0) + 1;
writeFileSync(join(outDir, 'summary.json'), `${JSON.stringify({ rows, failures }, null, 2)}\n`);
console.log(`\n${rows.join('\n')}\n\nFailing checks, by how many runs failed them:\n${Object.entries(failures).sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${v}× ${k}`).join('\n') || '  none'}\n\nRuns are in ${outDir}`);
if (!args['no-record']) appendFileSync(join(here, 'results.md'), `${rows.join('\n')}\n`);
