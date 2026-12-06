#!/usr/bin/env node
// Flow tools against browser tools: a fresh agent does the same inbox job twice, once through the tools the page
// registers with WebMCP and once with Playwright MCP's browser tools, and the harness checks the result from what the
// page reports. It spends money, so nothing runs it automatically. It builds the demo in its `bench` mode first.
//
// node bench/run.mjs [--model claude-haiku-5-5] [--runs 3] [--task all|<name>] [--arm all|tools|browser] [--budget 1]
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { isolatedArgs, isolatedEnv } from '../../../benchmarks/docs-agent/agent.mjs';
import { serve } from './server.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const app = resolve(here, '..');
const PLAYWRIGHT_MCP = '@playwright/mcp@0.0.86';

const { values: args } = parseArgs({
  options: {
    model: { type: 'string', default: 'claude-haiku-5-5' },
    runs: { type: 'string', default: '3' },
    task: { type: 'string', default: 'all' },
    arm: { type: 'string', default: 'all' },
    budget: { type: 'string', default: '1' },
    minutes: { type: 'string', default: '10' },
  },
});

const ALL = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11', 'm12', 'm13', 'm14', 'm15', 'm16', 'm17', 'm18'];
/** Each task: what the person asks, and what the page should report after. */
const TASKS = {
  acme: {
    text: 'Archive every message from Acme Supplies.',
    expect: { archived: ['m2', 'm5', 'm9', 'm15'], deleted: [] },
  },
  newsletters: {
    text: 'Delete the newsletters: every message from The Weekly Brief and from Design Digest. Leave everything else.',
    expect: { archived: [], deleted: ['m3', 'm6', 'm11', 'm13', 'm17'] },
  },
  appearance: {
    text: 'Switch the app to dark mode with square corners.',
    expect: { appearance: { scheme: 'dark', shape: 'square' } },
  },
};

function check(task, state) {
  if (!state) return { passed: false, why: 'the page reported nothing' };
  const want = TASKS[task].expect;
  if (want.appearance) {
    const off = Object.entries(want.appearance).filter(([k, v]) => state.appearance[k] !== v);
    const removed = state.removed.flatMap((r) => r.ids);
    if (off.length) return { passed: false, why: `appearance ${off.map(([k]) => `${k}=${state.appearance[k]}`).join(', ')}` };
    if (removed.length) return { passed: false, why: `also removed ${removed.join(', ')}` };
    return { passed: true };
  }
  const got = (how) => state.removed.filter((r) => r.how === how).flatMap((r) => r.ids).sort();
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === [...b].sort()[i]);
  const keep = ALL.filter((id) => ![...want.archived, ...want.deleted].includes(id));
  const lost = keep.filter((id) => !state.messages.includes(id));
  if (lost.length) return { passed: false, why: `removed ${lost.join(', ')}, which should stay` };
  if (!same(got('archived'), want.archived)) return { passed: false, why: `archived ${got('archived').join(', ') || 'nothing'}` };
  if (!same(got('deleted'), want.deleted)) return { passed: false, why: `deleted ${got('deleted').join(', ') || 'nothing'}` };
  return { passed: true };
}

const prompt = (arm, task, url) =>
  arm === 'tools'
    ? `Someone has the Daybook app open in their browser, on its Inbox. The tools you have act on that page. Do this for them: ${TASKS[task].text} Use only the tools you have. When you're done, say what you did in one sentence.`
    : `Someone has the Daybook app open at ${url}, on its Inbox. Use the browser tools to do this for them: ${TASKS[task].text} Use only the browser tools you have. When you're done, say what you did in one sentence.`;

function mcpConfig(arm, url, dir) {
  const server =
    arm === 'tools'
      ? { command: process.execPath, args: [join(here, 'mcp-flow-tools.mjs'), url], env: { PW_CHROMIUM: process.env.PW_CHROMIUM ?? '' } }
      : { command: 'npx', args: ['-y', PLAYWRIGHT_MCP, '--headless', '--isolated', '--output-dir', join(dir, 'pw'), ...(process.env.PW_CHROMIUM ? ['--executable-path', process.env.PW_CHROMIUM] : [])] };
  const file = join(dir, 'mcp.json');
  writeFileSync(file, JSON.stringify({ mcpServers: { app: server } }));
  return file;
}

/** One agent run: its transcript, counted. */
async function runOnce(arm, task, docs, outDir) {
  docs.reset();
  const work = mkdtempSync(join(tmpdir(), 'lede-flow-tools-'));
  const url = `${docs.url}/`;
  const env = isolatedEnv();
  const claudeArgs = [
    '-p', prompt(arm, task, url),
    '--model', args.model,
    '--output-format', 'stream-json', '--verbose',
    '--tools', '',
    '--mcp-config', mcpConfig(arm, url, work),
    '--permission-mode', 'bypassPermissions',
    '--max-budget-usd', args.budget,
    ...isolatedArgs(env),
  ];
  const started = Date.now();
  const lines = [];
  await new Promise((done) => {
    const child = spawn('claude', claudeArgs, { cwd: work, env, stdio: ['ignore', 'pipe', 'pipe'] });
    const timer = setTimeout(() => child.kill('SIGTERM'), Number(args.minutes) * 60_000);
    let buf = '';
    child.stdout.on('data', (c) => { buf += c; const parts = buf.split('\n'); buf = parts.pop(); lines.push(...parts.filter(Boolean)); });
    child.stderr.on('data', (c) => process.stderr.write(c));
    child.on('close', () => { clearTimeout(timer); if (buf.trim()) lines.push(buf); done(); });
  });
  // The page reports each change as it happens; give the last one a moment to land.
  await new Promise((r) => setTimeout(r, 500));
  const events = lines.flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const calls = events.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content.filter((c) => c.type === 'tool_use'));
  const result = events.find((e) => e.type === 'result') ?? {};
  const usage = result.usage ?? {};
  const tokens = (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.output_tokens ?? 0);
  const checked = check(task, docs.state());
  writeFileSync(join(outDir, `${arm}-${task}-${Date.now()}.jsonl`), lines.join('\n'));
  rmSync(work, { recursive: true, force: true });
  rmSync(env.CLAUDE_CONFIG_DIR, { recursive: true, force: true });
  return {
    arm, task,
    passed: checked.passed, why: checked.why,
    calls: calls.length,
    tools: calls.map((c) => c.name.replace(/^mcp__app__/, '')),
    tokens,
    cost: result.total_cost_usd ?? 0,
    seconds: Math.round((Date.now() - started) / 1000),
    answer: String(result.result ?? '').slice(0, 300),
  };
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

const tasks = args.task === 'all' ? Object.keys(TASKS) : [args.task];
const arms = args.arm === 'all' ? ['tools', 'browser'] : [args.arm];
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const outDir = join(here, 'runs', stamp);
mkdirSync(outDir, { recursive: true });
const build = spawnSync('npx', ['vite', 'build', '--mode', 'bench', '--outDir', 'dist-bench'], { cwd: app, stdio: 'inherit' });
if (build.status !== 0) process.exit(1);
const docs = await serve(join(app, 'dist-bench'));
const all = [];
for (const task of tasks) {
  for (const arm of arms) {
    for (let n = 1; n <= Number(args.runs); n++) {
      const r = await runOnce(arm, task, docs, outDir);
      all.push(r);
      appendFileSync(join(outDir, 'runs.jsonl'), JSON.stringify(r) + '\n');
      console.log(`${task} ${arm} #${n}: ${r.passed ? 'pass' : `FAIL (${r.why})`}, ${r.calls} calls, ${r.tokens} tokens, $${r.cost.toFixed(4)}, ${r.seconds}s`);
    }
  }
}
await docs.close();

const rows = [];
for (const task of tasks) for (const arm of arms) {
  const rs = all.filter((r) => r.task === task && r.arm === arm);
  rows.push(`| ${task} | ${arm} | ${rs.filter((r) => r.passed).length}/${rs.length} | ${median(rs.map((r) => r.calls))} | ${Math.round(median(rs.map((r) => r.tokens)) / 1000)}k | $${median(rs.map((r) => r.cost)).toFixed(3)} | ${median(rs.map((r) => r.seconds))}s |`);
}
const table = [`${args.model}, ${args.runs} runs each, medians. ${stamp}`, '', '| Task | Tools | Passed | Tool calls | Tokens | Cost | Time |', '| --- | --- | --- | --- | --- | --- | --- |', ...rows].join('\n');
writeFileSync(join(outDir, 'summary.md'), table + '\n');
console.log('\n' + table);
