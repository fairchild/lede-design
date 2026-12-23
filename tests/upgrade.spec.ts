import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { expect, test } from '@playwright/test';

// `npx lede-design@<version> upgrade`, run as npm would run it: the package is copied out of dist-npm with a version of
// its own, and a small registry serves two releases. The project starts as the first release, and each test edits it.
test.skip(({ isMobile }) => isMobile, 'no page is opened, so one run says it');

type Files = Record<string, string>;
interface Item { name: string; files: Files; needs?: string[]; packages?: string[] }
const lines = (...all: string[]) => `${all.join('\n')}\n`;
const LIST = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const OLD: Item[] = [
  { name: 'button', files: { 'components/lede/button.tsx': lines(...LIST), 'components/lede/docs/button.md': 'old docs\n' }, packages: ['@base/ui@^1.0.0'] },
  { name: 'list', files: { 'components/lede/list.tsx': 'list\n', 'components/lede/old-part.ts': 'part\n' }, needs: ['button'] },
  { name: 'chat', files: { 'components/lede/chat.tsx': 'chat\n' } },
];
const NEW: Item[] = [
  { name: 'button', files: { 'components/lede/button.tsx': lines('ONE', ...LIST.slice(1)), 'components/lede/docs/button.md': 'new docs\n' }, packages: ['@base/ui@^1.2.0'] },
  { name: 'list', files: { 'components/lede/list.tsx': 'new list\n' }, needs: ['button', 'notice'] },
  { name: 'notice', files: { 'components/lede/notice.tsx': 'notice\n' }, packages: ['announcer@^3.0.0'] },
  { name: 'chat', files: { 'components/lede/chat.tsx': 'new chat\n' } },
];

let server: Server;
let packed: string;
let app: string;
const path = (file: string) => join(app, 'src', file);
const read = (file: string) => readFileSync(path(file), 'utf8');
const put = (file: string, text: string) => {
  mkdirSync(dirname(path(file)), { recursive: true });
  writeFileSync(path(file), text);
};
const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args], { cwd: app });
const commit = () => { git('add', '-A'); git('commit', '-qm', 'edits'); };
/** Runs it while this process serves the registry. */
const upgrade = (...args: string[]) => new Promise<{ code: number | null; out: string }>((done) => {
  const run = spawn('node', [join(packed, 'upgrade.mjs'), 'upgrade', ...args], { cwd: app });
  let out = '';
  for (const stream of [run.stdout, run.stderr]) stream.on('data', (text) => { out += text; });
  run.on('close', (code) => done({ code, out }));
});

test.beforeAll(async () => {
  const served = (items: Item[]) => Object.fromEntries([
    ['registry', { items: items.map((item) => entry(item, false)) }],
    ...items.map((item) => [item.name, entry(item, true)] as const),
  ]);
  const entry = (item: Item, content: boolean) => ({
    name: item.name, dependencies: item.packages, registryDependencies: item.needs?.map((name) => `@lede/${name}`),
    files: Object.entries(item.files).map(([target, text]) => ({ target, ...(content ? { content: text } : {}) })),
  });
  const releases: Record<string, Record<string, unknown>> = { '1.0.0': served(OLD), '1.1.0': served(NEW) };
  server = createServer((request, response) => {
    const [, version, name] = /^\/r\/v([^/]+)\/(.+)\.json$/.exec(request.url ?? '') ?? [];
    const found = releases[version]?.[name];
    response.writeHead(found ? 200 : 404).end(JSON.stringify(found ?? {}));
  });
  await new Promise<void>((ready) => { server.listen(0, '127.0.0.1', ready); });
  packed = mkdtempSync(join(tmpdir(), 'lede-npm-'));
  cpSync('dist-npm/upgrade.mjs', join(packed, 'upgrade.mjs'));
  writeFileSync(join(packed, 'package.json'), JSON.stringify({ version: '1.1.0', type: 'commonjs' }));
  writeFileSync(join(packed, 'upgrading.md'), '# Notes\n\n## Each release\n\n### 1.1.0\n\n- Rename it.\n\n### 1.0.0\n\n- Already done.\n');
});
test.afterAll(() => { server.close(); rmSync(packed, { recursive: true, force: true }); });

test.beforeEach(() => {
  app = mkdtempSync(join(tmpdir(), 'lede-app-'));
  const { port } = server.address() as AddressInfo;
  writeFileSync(join(app, 'components.json'), JSON.stringify({ registries: { '@lede': `http://127.0.0.1:${port}/r/v1.0.0/{name}.json` } }));
  // Chat isn't installed.
  for (const item of OLD.slice(0, 2)) for (const [file, text] of Object.entries(item.files)) put(file, text);
  git('init', '-q');
  commit();
});
// A skipped test made no project, and this still runs after it.
test.afterEach(() => { if (app) rmSync(app, { recursive: true, force: true }); });

test('replaces what nobody edited, merges what they did and says what’s left to do', async () => {
  put('components/lede/button.tsx', lines(...LIST.slice(0, -1), 'MINE'));
  commit();
  const { code, out } = await upgrade();
  expect(out).toContain('Lede 1.0.0 to 1.1.0');
  expect(code).toBe(0);
  expect(read('components/lede/button.tsx')).toBe(lines('ONE', ...LIST.slice(1, -1), 'MINE'));
  expect(read('components/lede/list.tsx')).toBe('new list\n');
  // A new dependency comes too, and an item that isn't installed doesn't.
  expect(read('components/lede/notice.tsx')).toBe('notice\n');
  expect(existsSync(path('components/lede/chat.tsx'))).toBe(false);
  // A file Lede dropped may still be imported, so it's named and kept.
  expect(out).toMatch(/no longer part of Lede.*\n {2}src\/components\/lede\/old-part\.ts/);
  expect(existsSync(path('components/lede/old-part.ts'))).toBe(true);
  expect(out).toContain("npm install '@base/ui@^1.2.0' 'announcer@^3.0.0'");
  expect(out).toContain('Rename it.');
  expect(out).not.toContain('Already done.');
  expect(readFileSync(join(app, 'components.json'), 'utf8')).toContain('/r/v1.1.0/{name}.json');
});

test('marks lines both changed as a conflict, and exits with 1', async () => {
  put('components/lede/button.tsx', lines('MINE', ...LIST.slice(1)));
  commit();
  const { code, out } = await upgrade();
  expect(code).toBe(1);
  expect(out).toMatch(/1 with conflicts.*\n {2}src\/components\/lede\/button\.tsx/);
  expect(read('components/lede/button.tsx')).toContain('<<<<<<< yours\nMINE\n=======\nONE\n>>>>>>> lede 1.1.0\n');
});

test('changes nothing over uncommitted edits or as a dry run', async () => {
  const status = () => git('status', '--porcelain').toString();
  const dry = await upgrade('--dry-run');
  expect(dry.out).toContain('nothing was changed');
  expect(dry.out).toContain('src/components/lede/list.tsx');
  expect(status()).toBe('');
  put('components/lede/list.tsx', 'my list\n');
  const refused = await upgrade();
  expect(refused.code).toBe(2);
  expect(refused.out).toContain(' M src/components/lede/list.tsx');
  expect(read('components/lede/list.tsx')).toBe('my list\n');
  expect(status()).toBe(' M src/components/lede/list.tsx\n');
});

test('the package ships it as a command, with the CHANGELOG’s upgrade notes', () => {
  const manifest = JSON.parse(readFileSync('dist-npm/package.json', 'utf8')) as { bin: Record<string, string>; files: string[] };
  expect(manifest.bin).toEqual({ 'lede-design': 'upgrade.mjs' });
  expect(manifest.files).toEqual(expect.arrayContaining(['upgrade.mjs', 'upgrading.md']));
  const notes = readFileSync('dist-npm/upgrading.md', 'utf8');
  expect(notes).toContain('### 0.8.0\n\n- Rename any `--look-*` token');
  expect(notes).not.toContain('{{');
});
