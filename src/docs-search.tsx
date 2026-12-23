import * as React from 'react';
import { useLocation } from 'react-router';
import { CommandButton, CommandPalette, type CommandItem } from '@lede/blocks/command-palette';
import { focusLanding } from '@lede/input-modality';
import { IconBlocks, IconBook, IconGear, IconGitHub, IconInbox, IconLayers, IconLayout, IconSwatch } from '@/icons';
import { LOOKS, useLook, useSetLook } from '@/look-switcher';
import { CHOICES } from '@/pages/docs/Choose';
import { useAppearance } from '@/theme';

/* The docs' search: every page, every part of Lede by what it's for, and the site's appearance as commands. */

const PAGES: CommandItem[] = [
  { id: 'page-overview', title: 'Overview', description: 'What Lede is and how to install it', href: '/', keywords: ['home', 'start', 'setup', 'getting started'], icon: <IconBook />, suggested: true },
  { id: 'page-foundations', title: 'Foundations', description: 'Every token, with its value in each theme', href: '/foundations', keywords: ['tokens', 'colors', 'type', 'spacing', 'radius', 'shadow'], icon: <IconSwatch />, suggested: true },
  { id: 'page-components', title: 'Components', description: 'The primitives, each with its code', href: '/components', icon: <IconBlocks />, suggested: true },
  { id: 'page-blocks', title: 'Blocks', description: 'The larger parts of a screen', href: '/blocks', icon: <IconLayers />, suggested: true },
  { id: 'page-layouts', title: 'Layouts', description: 'Page layouts and their regions', href: '/layouts', keywords: ['sidebar', 'panels', 'shell'], icon: <IconLayout />, suggested: true },
  { id: 'page-choose', title: 'Choose a part', description: 'What you’re building, and the part that does it', href: '/choose', icon: <IconBook />, suggested: true },
  { id: 'page-data-table', title: 'Data table guide', description: 'Client and server mode, search and states', href: '/blocks/data-table', keywords: ['grid', 'rows', 'pagination'], icon: <IconLayers /> },
  { id: 'page-chat', title: 'Chat guide', description: 'A conversation on useChat()', href: '/blocks/chat', keywords: ['ai', 'assistant', 'llm'], icon: <IconLayers /> },
  { id: 'page-command-palette', title: 'Search and commands guide', description: 'CommandPalette, CommandSearch and how they rank', href: '/blocks/command-palette', keywords: ['cmd k', 'ctrl k', 'spotlight', 'launcher', 'hybrid'], icon: <IconLayers /> },
  { id: 'page-looks', title: 'Looks', description: 'Whole visual styles over the same components', href: '/looks', keywords: ['theme', 'style'], icon: <IconSwatch /> },
  { id: 'page-agent-actions', title: 'Agent actions', description: 'How a screen shows what an agent did', href: '/agent-actions', keywords: ['ai'], icon: <IconLayers /> },
  { id: 'page-integrations', title: 'Integrations', description: 'Lede on a plain HTML page, in Claude and with json-render', href: '/integrations', keywords: ['no build', 'cdn', 'artifact'], icon: <IconBlocks /> },
  { id: 'page-decisions', title: 'Decisions', description: 'How Lede is built, and why', href: '/decisions', icon: <IconBook /> },
  { id: 'page-daybook', title: 'Daybook, the demo app', description: 'An app built only from Lede', href: '/app', keywords: ['example'], icon: <IconInbox /> },
].map((page) => ({ ...page, group: 'Page' }));

const PARTS: CommandItem[] = CHOICES.flatMap(({ choices }) => choices.map((c) => ({
  id: `part-${c.item}`, title: c.title, description: c.need, keywords: [c.item, c.note], href: c.href, group: 'Part', icon: <IconBlocks />,
})));

function useCommands(): CommandItem[] {
  const { prefs, setPrefs } = useAppearance();
  const look = useLook();
  const setLook = useSetLook();
  const mode = (scheme: 'auto' | 'light' | 'dark', title: string, keywords: string[]) => (
    { id: `mode-${scheme}`, title, keywords: ['appearance', 'theme', 'mode', ...keywords], suggested: scheme !== prefs.scheme, onSelect: () => setPrefs({ ...prefs, scheme }) }
  );
  return [
    mode('light', 'Use light mode', []),
    mode('dark', 'Use dark mode', ['night']),
    mode('auto', 'Match the system’s mode', ['automatic']),
    { id: 'contrast', title: prefs.highContrast ? 'Turn off increased contrast' : 'Increase contrast', keywords: ['accessibility', 'appearance'], onSelect: () => setPrefs({ ...prefs, highContrast: !prefs.highContrast }) },
    ...LOOKS.filter((l) => l.id !== look).map((l) => ({ id: `look-${l.id}`, title: `Use the ${l.name} look`, keywords: ['theme', 'style'], onSelect: () => setLook(l.id) })),
  ].map((command) => ({ ...command, group: 'Command', icon: <IconGear /> }));
}

const LINKS: CommandItem[] = [
  { id: 'link-github', title: 'Lede on GitHub', group: 'Link', href: 'https://github.com/fairchild/lede-design', keywords: ['source', 'repository', 'issues'], icon: <IconGitHub /> },
];

const Open = React.createContext<() => void>(() => {});

/** Opens the docs' search. The sidebar shows one on wide screens and the page's top on narrow ones. */
export function DocsSearchButton() {
  return <CommandButton label="Search docs" aria-haspopup="dialog" onClick={React.useContext(Open)} />;
}

/** The docs' search around the pages that open it: one palette, whichever button or key asks for it. */
export function DocsSearch({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const show = React.useCallback(() => setOpen(true), []);
  const commands = useCommands();
  const { key, hash } = useLocation();
  // A result that names a section lands on its heading, as one that names a page lands on its h1.
  const chosen = React.useRef<string | null>(null);
  React.useLayoutEffect(() => {
    const target = chosen.current;
    chosen.current = null;
    if (!target || target !== hash) return;
    const heading = document.getElementById(target.slice(1));
    if (!heading) return;
    heading.tabIndex = -1;
    focusLanding(heading);
  }, [key, hash]);
  const items = [...PAGES, ...PARTS, ...LINKS].map((item) => (
    item.href?.includes('#') ? { ...item, onSelect: () => { chosen.current = item.href!.slice(item.href!.indexOf('#')); } } : item
  ));
  return (
    <Open.Provider value={show}>
      {children}
      <CommandPalette label="Search the docs" placeholder="Search pages, parts and commands" items={[...items, ...commands]} open={open} onOpenChange={setOpen} />
    </Open.Provider>
  );
}
