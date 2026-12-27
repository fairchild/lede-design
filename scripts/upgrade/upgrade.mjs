#!/usr/bin/env node
// Moves a project's copy of Lede to this release and keeps the edits made to it: `npx lede-design@<version> upgrade`.
//
// `npx shadcn add -o` overwrites a file. This merges three: the release the project is on, the project's own file and
// this release. A file nobody edited is replaced, an edited one takes Lede's changes around the edits, and where both
// changed the same lines the file gets git's conflict markers. It runs in a clean git tree, so `git diff` shows
// everything it did and `git checkout` undoes it.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';

const HERE = import.meta.dirname;
const HELP = `Usage: npx lede-design@<version> upgrade [--from <version>] [--dry-run]

Moves the Lede files in this project to the version named after the @, and keeps your edits.

  --from <version>  the release the files came from, when the @lede URL in components.json doesn't name one
  --dry-run         say what would change, and change nothing`;

const stop = (message) => {
  console.error(message);
  process.exit(2);
};
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const same = (a, b) => a.replaceAll('\r\n', '\n') === b.replaceAll('\r\n', '\n');
const parts = (version) => version.split('-')[0].split('.').map(Number);
const newer = (a, b) => {
  const [x, y] = [parts(a), parts(b)];
  const at = x.findIndex((n, i) => n !== y[i]);
  return at >= 0 && x[at] > y[at];
};

/** The notes for each release after `from`, up to `to`: upgrading.md's `### <version>` sections. A build between releases has `### Unreleased` too. */
export function notesBetween(text, from, to) {
  return text.split(/^(?=###? )/m).slice(1).flatMap((section) => {
    const version = /^###? (\S+)/.exec(section)[1];
    const due = version === 'Unreleased' || (/^\d/.test(version) && newer(version, from) && !newer(version, to));
    return due ? [section.trim()] : [];
  });
}

/** Lede's changes from `base` to `next`, made to the project's own text. */
function merge(mine, base, next, names) {
  const folder = mkdtempSync(join(tmpdir(), 'lede-'));
  try {
    const paths = Object.entries({ mine, base, next }).map(([name, text]) => {
      writeFileSync(join(folder, name), text);
      return join(folder, name);
    });
    const run = spawnSync('git', ['merge-file', '-p', '-L', 'yours', '-L', names.base, '-L', names.next, ...paths], { encoding: 'utf8', maxBuffer: 2 ** 28 });
    if (run.status === null || run.status < 0 || run.status > 127) stop(`git merge-file failed: ${run.stderr}`);
    return { text: run.stdout, conflicts: run.status };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

async function upgrade({ to, from: given, dryRun }) {
  if (!existsSync('components.json')) stop('There’s no components.json here. Run this in the folder that has it.');
  const settings = readFileSync('components.json', 'utf8');
  const entry = JSON.parse(settings).registries?.['@lede'];
  const template = typeof entry === 'string' ? entry : entry?.url;
  if (!template) stop('components.json has no @lede registry, so there’s no copy of Lede to upgrade.');
  const pinned = /\/v(\d+\.\d+\.\d+[^/]*)\//.exec(template)?.[1];
  const from = given ?? pinned;
  if (!from) stop('The @lede URL in components.json names no version. Add --from with the release your files came from.');
  if (from === to) stop(`This project is on ${to} already.`);
  if (newer(from, to)) stop(`This project is on ${from}, which is later than ${to}.`);

  const root = ['src/', ''].find((folder) => existsSync(`${folder}components/lede`));
  if (root === undefined) stop('There’s no components/lede folder here, in src/ or beside components.json.');
  const folders = [`${root}components/lede`, `${root}styles/lede`, 'components.json'];
  let changed;
  try {
    changed = git('status', '--porcelain', '--', ...folders.filter((path) => existsSync(path))).trimEnd();
  } catch {
    stop('This needs a git repository, so you can see what it changed and undo it.');
  }
  if (changed && !dryRun) stop(`Commit or stash these first, so you can tell your edits from the upgrade:\n${changed}`);

  const urlFor = (version, name) => (pinned ? template.replace(`/v${pinned}/`, `/v${version}/`) : template.replace(/\/r\/(?:next\/)?/, `/r/v${version}/`)).replace('{name}', name);
  const loaded = new Map();
  const load = (version, name) => {
    const url = urlFor(version, name);
    if (!loaded.has(url)) {
      loaded.set(url, fetch(url).then(async (response) => {
        if (response.status === 404) return null;
        if (!response.ok) stop(`${url} answered ${response.status}.`);
        return response.json();
      }, (error) => stop(`${url} couldn’t be reached: ${error.cause?.message ?? error.message}`)));
    }
    return loaded.get(url);
  };
  const index = await load(from, 'registry');
  if (!index) stop(`${urlFor(from, 'registry')} wasn’t found, so ${from} may not be a release.`);

  // An item is installed when every file of its is here. Its new version can need items the project doesn't have yet.
  const here = (file) => existsSync(root + file.target);
  const isDocs = (file) => file.target?.includes('/docs/');
  const installed = index.items.filter((item) => item.files?.some((f) => f.target && !isDocs(f)) && item.files.every((f) => !f.target || isDocs(f) || here(f))).map((item) => item.name);
  if (!installed.length) stop(`No item of ${from} is whole in ${root}components/lede.`);
  const before = new Map(), after = new Map(), needs = new Map(), had = new Map(), gone = [];
  const collect = (item, files, packages) => {
    for (const file of item.files ?? []) if (file.target) files.set(file.target, file.content);
    for (const spec of item.dependencies ?? []) packages.set(spec.replace(/(?<=.)@[^@/]*$/, ''), spec);
  };
  const queue = [...installed], seen = new Set();
  while (queue.length) {
    const batch = queue.splice(0).filter((name) => !seen.has(name) && seen.add(name));
    for (const [name, old, next] of await Promise.all(batch.map(async (name) => [name, await load(from, name), await load(to, name)]))) {
      if (old) collect(old, before, had);
      if (!next) { gone.push(name); continue; }
      collect(next, after, needs);
      queue.push(...(next.registryDependencies ?? []).filter((d) => d.startsWith('@lede/')).map((d) => d.slice('@lede/'.length)));
    }
  }

  const done = { updated: [], merged: [], added: [], conflicts: [], removed: [] };
  const write = (path, text) => {
    if (dryRun) return;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  };
  const names = { base: `lede ${from}`, next: `lede ${to}` };
  for (const [target, next] of [...after].sort(([a], [b]) => a.localeCompare(b))) {
    const path = root + target;
    const base = before.get(target);
    if (!existsSync(path)) {
      // A docs file the project deleted stays deleted.
      if (base !== undefined && isDocs({ target })) continue;
      write(path, next);
      done.added.push(path);
      continue;
    }
    const mine = readFileSync(path, 'utf8');
    if (same(mine, next) || (base !== undefined && same(base, next))) continue;
    if (base !== undefined && same(mine, base)) {
      write(path, next);
      done.updated.push(path);
      continue;
    }
    const { text, conflicts } = merge(mine, base ?? '', next, names);
    write(path, text);
    done[conflicts ? 'conflicts' : 'merged'].push(path);
  }
  for (const target of before.keys()) if (!after.has(target) && existsSync(root + target)) done.removed.push(root + target);
  if (pinned) write('components.json', settings.replace(`/v${pinned}/`, `/v${to}/`));

  const say = (title, paths) => { if (paths.length) console.log(`\n${title}\n${paths.map((p) => `  ${p}`).join('\n')}`); };
  console.log(`Lede ${from} to ${to}${dryRun ? ', as a dry run: nothing was changed' : ''}. ${installed.length} items are installed.`);
  say(`${done.updated.length} replaced, which you hadn’t edited:`, done.updated);
  say(`${done.merged.length} merged with your edits. Read these:`, done.merged);
  say(`${done.added.length} added:`, done.added);
  say(`${done.removed.length} no longer part of Lede. Delete each once nothing of yours imports it:`, done.removed);
  say('Items that left the registry:', gone);
  say(`${done.conflicts.length} with conflicts, where you and Lede changed the same lines. Settle each <<<<<<< block:`, done.conflicts);
  const packages = [...needs].filter(([name, spec]) => had.get(name) !== spec).map(([, spec]) => spec);
  if (packages.length) console.log(`\nInstall the packages it needs:\n  npm install ${packages.map((p) => `'${p}'`).join(' ')}`);
  if (!pinned) console.log(`\nPoint @lede in components.json at ${urlFor(to, '{name}')}`);
  const notes = notesBetween(readFileSync(join(HERE, 'upgrading.md'), 'utf8'), from, to);
  if (notes.length) console.log(`\nWhat to change in your own code:\n\n${notes.join('\n\n')}`);
  console.log('\nThen run your typecheck and tests, and look at `git diff`.');
  if (done.conflicts.length) process.exitCode = 1;
}

if (existsSync(process.argv[1]) && realpathSync(process.argv[1]) === import.meta.filename) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { from: { type: 'string' }, 'dry-run': { type: 'boolean' }, help: { type: 'boolean', short: 'h' } },
  });
  if (values.help || positionals.length !== 1 || positionals[0] !== 'upgrade') {
    console.log(HELP);
    process.exit(values.help ? 0 : 2);
  }
  await upgrade({ to: JSON.parse(readFileSync(join(HERE, 'package.json'), 'utf8')).version, from: values.from, dryRun: values['dry-run'] });
}
