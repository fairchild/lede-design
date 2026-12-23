// Puts Lede where `npx shadcn add` puts it, from this repo's source: each file of the items the app uses, and of what
// they depend on, goes to its `target` in registry.json. An app of your own runs the CLI instead.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';

const USED = ['button', 'data-table', 'dialog', 'list', 'page', 'page-header', 'radio-group', 'select', 'status-text', 'summary-card', 'text-field', 'theme-provider', 'toast'];
const ROOT = '../..';

execFileSync('node', ['scripts/build-tokens.mjs'], { cwd: ROOT, stdio: 'inherit' });
const { items } = JSON.parse(readFileSync(`${ROOT}/registry.json`, 'utf8'));
const installed = new Set();
const install = (name) => {
  if (installed.has(name)) return;
  installed.add(name);
  const item = items.find((i) => i.name === name);
  if (!item) throw new Error(`registry.json has no item named ${name}`);
  for (const { path, target } of item.files) {
    mkdirSync(dirname(target), { recursive: true });
    cpSync(`${ROOT}/${path}`, target);
  }
  for (const dependency of item.registryDependencies ?? []) install(dependency.replace('@lede/', ''));
};
for (const folder of ['components/lede', 'styles/lede']) rmSync(folder, { recursive: true, force: true });
USED.forEach(install);
console.log(`Installed ${installed.size} items`);
