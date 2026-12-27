import * as React from 'react';
import { PageHeader } from '@lede/blocks/page-header';
import { CommandPalette, CommandSearch, type CommandItem } from '@lede/blocks/command-palette';
import { Button } from '@lede/button';
import { DEMO_COMMANDS, DEMO_RECORDS, searchByMeaning } from '@/data/command-demo';
import { CodeExample } from './CodeExample';
import { Live, ReferenceLinks } from './twin';

const SEARCH = `<CommandPalette
  label="Search"
  items={[...pages, ...commands]}
  search={async (query, { signal }) => {
    const response = await fetch(\`/api/search?q=\${encodeURIComponent(query)}\`, { signal });
    if (!response.ok) throw new Error('The search failed.');
    return response.json(); // [{ id, title, group, description, href }], best first
  }}
  trigger={<CommandButton label="Search" />}
/>`;

const FIELD = `<CommandSearch label="Search messages" items={messages} search={searchByMeaning} />`;

const RANK = `import { fuseRanks, rankItems } from '@/components/lede/blocks/search-rank';

const byWord = rankItems(documents, query).map(({ item }) => item.id);
const byMeaning = await nearestTo(await embed(query)); // ids, best first
const best = fuseRanks([byWord, byMeaning]).slice(0, 20);`;

export function CommandDemo() {
  const [open, setOpen] = React.useState(false);
  const [ran, setRan] = React.useState('');
  const items = React.useMemo<CommandItem[]>(() => [
    ...DEMO_COMMANDS.map(({ done, ...command }) => ({ ...command, onSelect: () => setRan(done) })), ...DEMO_RECORDS,
  ], []);
  return (
    <div className="docs-demo-col docs-command-demo">
      <CommandSearch label="Search Daybook" items={items} search={searchByMeaning} />
      <div className="docs-buttons"><Button variant="tinted" onClick={() => setOpen(true)} aria-haspopup="dialog">Open the same search as a palette</Button></div>
      <p className="docs-intro" role="status">{ran}</p>
      <CommandPalette label="Search Daybook in a palette" placeholder="Search Daybook" items={items} search={searchByMeaning} shortcut={false} open={open} onOpenChange={setOpen} />
    </div>
  );
}

export function CommandPalettePage() {
  return (
    <div className="ld-flow">
      <PageHeader title="Search and commands" back={{ href: '/blocks', label: 'Blocks' }} summary="One search over pages, records and commands, in a palette that ⌘K opens or a field in the page. Words match as they’re typed, and results from a second search blend in." />
      <ReferenceLinks items={['command-palette']} />

      <section aria-labelledby="cmd-try" className="docs-section">
        <h2 id="cmd-try" className="text-title-3">Try it</h2>
        <p className="docs-intro">This searches Daybook, the demo app: its messages, its work items and three commands. “budget” matches words. “trip” is in none of them, and finds the offsite by meaning. The search by meaning is a short list of topics written for this page, standing in for a server. These docs use the same palette: press ⌘K, or Ctrl K, anywhere here.</p>
        <Live><CommandDemo /></Live>
      </section>

      <section aria-labelledby="cmd-use" className="docs-section">
        <h2 id="cmd-use" className="text-title-3">Use it</h2>
        <p className="docs-intro">Render one CommandPalette for the whole app, inside its LinkProvider, and give it what the browser already has as <code>items</code>. An item with <code>href</code> is a link, and one with <code>onSelect</code> is a command. <code>search</code> asks your server for the rest.</p>
        <CodeExample label="Code for a palette with a server search" language="tsx" code={SEARCH} defaultOpen />
        <p className="docs-intro">CommandSearch takes the same <code>items</code> and <code>search</code>, and shows its results under a field in the page. For a list that narrows in place, use SearchField.</p>
        <CodeExample label="Code for a field in the page" language="tsx" code={FIELD} />
      </section>

      <section aria-labelledby="cmd-rank" className="docs-section">
        <h2 id="cmd-rank" className="text-title-3">How results are ordered</h2>
        <ul className="docs-intro">
          <li><strong>Words</strong> match <code>items</code> on every letter. Each word of the query has to match: a whole word counts most, then the start of one, then part of one. Filler words in English, such as “how do I”, are left out. When nothing matches, a word of four letters or more with one typing slip after its first letter does, and then items that match some of the words do, unless the second search found something. The title counts most, then <code>keywords</code>, <code>group</code> and <code>description</code>.</li>
          <li><strong>The second search</strong> runs once typing pauses, and returns its own order. Search by meaning, full text on a server or both fit here.</li>
          <li><strong>The blend</strong> uses each result’s place in the two lists, so their scores don’t have to compare. A result in both rises above one that a single list puts first.</li>
          <li><strong>The highlighted result stays put</strong> when the second search answers, so Enter opens what was highlighted as it was pressed.</li>
          <li><strong>When nothing matches</strong>, <code>fallback</code> shows what to try next, such as a page to browse. These docs offer the list of parts and GitHub.</li>
          <li>If the second search fails, the matches from <code>items</code> stay and a line says some results may be missing.</li>
        </ul>
        <p className="docs-intro">Both steps are plain functions with no React in them, so a server can blend with them too.</p>
        <CodeExample label="Code for the same ranking on a server" language="tsx" code={RANK} />
      </section>

      <section aria-labelledby="cmd-keys" className="docs-section">
        <h2 id="cmd-keys" className="text-title-3">Keys and focus</h2>
        <ul className="docs-intro">
          <li>⌘K on Apple devices and Ctrl K elsewhere opens the palette, and closes it again. <code>shortcut</code> takes another letter, or <code>false</code>. The keys do nothing while another dialog is open.</li>
          <li>The arrow keys move through the results and Enter opens the highlighted one. Results with <code>href</code> are links, so a ⌘ or Ctrl click opens a new tab and leaves the palette open.</li>
          <li>Escape clears the text, then closes the palette, and the browser’s Back closes it too. In a CommandSearch it closes the results, clears the text, then goes on to the page.</li>
          <li>Focus stays in the field while results change, and returns to where it was when the palette closes, unless the choice moved it, as a new page does.</li>
          <li>The number of results is announced once typing pauses.</li>
        </ul>
      </section>
    </div>
  );
}
