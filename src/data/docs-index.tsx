import type { CommandItem } from '@lede/blocks/command-palette';
import { IconBlocks, IconBook, IconGitHub, IconInbox, IconLayers, IconLayout, IconSwatch } from '@/icons';
import { CHOICES } from '@/pages/docs/Choose';

const PAGES: CommandItem[] = [
  { id: 'page-overview', title: 'Overview', description: 'What Lede is and how to install it', href: '/', keywords: ['lede', 'about', 'home', 'start', 'getting started', 'introduction'], icon: <IconBook />, suggested: true },
  { id: 'page-foundations', title: 'Foundations', description: 'Every token, with its value in each theme', href: '/foundations', keywords: ['tokens', 'variables', 'colors', 'colour', 'palette', 'typography', 'fonts', 'type scale', 'spacing', 'radius', 'border', 'shadow', 'elevation', 'opacity', 'breakpoints', 'responsive', 'motion', 'animation', 'transition', 'z-index', 'tailwind'], icon: <IconSwatch />, suggested: true },
  { id: 'page-components', title: 'Components', description: 'The primitives, each with its code', href: '/components', keywords: ['primitives', 'elements', 'widgets'], icon: <IconBlocks />, suggested: true },
  { id: 'page-blocks', title: 'Blocks', description: 'The larger parts of a screen', href: '/blocks', keywords: ['patterns', 'templates'], icon: <IconLayers />, suggested: true },
  { id: 'page-layouts', title: 'Layouts', description: 'Page layouts and their regions', href: '/layouts', keywords: ['sidebar', 'panels', 'shell', 'grid', 'columns'], icon: <IconLayout />, suggested: true },
  { id: 'page-choose', title: 'Choose a part', description: 'What you’re building, and the part that does it', href: '/choose', keywords: ['which component'], icon: <IconBook />, suggested: true },
  { id: 'page-install', title: 'Install', description: 'The commands that add Lede to a React project', href: '/#install', keywords: ['installation', 'setup', 'set up', 'add', 'npm', 'npx', 'shadcn', 'registry', 'vite', 'tailwind', 'cli'], icon: <IconBook /> },
  { id: 'page-chat-demo', title: 'Chat demo, full screen', description: 'A conversation with the whole window to itself', href: '/blocks/chat/demo', keywords: ['chatbot', 'assistant', 'chatgpt', 'example', 'ai'], icon: <IconLayers /> },
  { id: 'page-data-table', title: 'Data table guide', description: 'Client and server mode, search and states', href: '/blocks/data-table', keywords: ['datagrid', 'grid', 'rows', 'pagination'], icon: <IconLayers /> },
  { id: 'page-looks', title: 'Looks', description: 'Whole visual styles over the same components', href: '/looks', keywords: ['themes', 'styles', 'skins'], icon: <IconSwatch /> },
  { id: 'page-agent-actions', title: 'Agent actions', description: 'How a screen shows what an agent did', href: '/agent-actions', keywords: ['ai', 'approve', 'undo'], icon: <IconLayers /> },
  { id: 'page-integrations', title: 'Integrations', description: 'Lede on a plain HTML page, in Claude and with json-render', href: '/integrations', keywords: ['no build', 'cdn', 'script tag', 'artifact'], icon: <IconBlocks /> },
  { id: 'page-decisions', title: 'Decisions', description: 'How Lede is built, and why', href: '/decisions', keywords: ['architecture', 'rationale', 'router', 'testing'], icon: <IconBook /> },
  { id: 'page-accessibility', title: 'Accessibility', description: 'Focus, keyboard, contrast and reduced motion', href: '/decisions#accessibility', keywords: ['a11y', 'wcag', 'aria', 'screen reader', 'focus ring'], icon: <IconBook /> },
  { id: 'page-agent', title: 'Use with an agent', description: 'What a coding agent reads', href: '/#agent', keywords: ['llms.txt', 'llm', 'claude', 'cursor', 'skill', 'markdown'], icon: <IconBook /> },
  { id: 'page-daybook', title: 'Daybook, the demo app', description: 'An app built only from Lede', href: '/app', keywords: ['example', 'sample'], icon: <IconInbox /> },
].map((page) => ({ ...page, group: 'Page' }));

const PART_ALIASES: Record<string, string[]> = {
  'accent-picker': ['color picker', 'brand color', 'swatches'],
  'agent-changes': ['diff', 'approve', 'proposal', 'ai'],
  'agent-plan': ['task list', 'todo', 'steps', 'clarifying questions', 'ask user', 'human in the loop', 'progress'],
  'alert-dialog': ['popup', 'confirm', 'confirmation', 'delete'],
  'app-shell': ['sidebar', 'navbar', 'navigation', 'bottom nav', 'layout'],
  avatar: ['profile picture', 'user image'],
  button: ['cta', 'link button', 'icon button', 'submit'],
  card: ['panel', 'surface', 'box'],
  chat: ['guide', 'chatbot', 'assistant', 'ai', 'llm', 'vercel ai sdk', 'usechat', 'messages', 'prompt'],
  checkbox: ['tick', 'multi select', 'check'],
  'code-block': ['syntax', 'snippet', 'terminal', 'pre', 'copy code'],
  'command-palette': ['guide', 'cmd k', 'ctrl k', 'spotlight', 'launcher', 'combobox', 'autocomplete', 'typeahead', 'hybrid search', 'shortcut'],
  'daily-brief': ['dashboard', 'home'],
  'trend-chart': ['graph', 'line chart', 'bar chart', 'sparkline', 'data visualization'],
  'sign-in': ['login', 'log in', 'authentication', 'password', 'one-time code'],
  'filter-bar': ['faceted filter', 'facets', 'narrow a table', 'filter menu'],
  'data-table': ['datagrid', 'data grid', 'sorting', 'filter', 'pagination', 'multi select'],
  disclosure: ['accordion', 'collapse', 'collapsible', 'expand', 'details'],
  'empty-state': ['no data', 'no results', 'placeholder', 'blank'],
  dialog: ['modal', 'popup', 'sheet', 'drawer', 'bottom sheet', 'form dialog'],
  'form-section': ['fieldset', 'form group'],
  'glass-bar': ['tab bar', 'bottom nav', 'toolbar', 'glassmorphism', 'blur'],
  inbox: ['email client', 'mail', 'messages'],
  list: ['menu', 'dropdown', 'actions menu', 'context menu', 'overflow menu', 'items'],
  'look-brutal': ['neobrutalism', 'brutalist'],
  'look-skeuo': ['neumorphism', 'skeuomorphism'],
  'look-broadsheet': ['editorial', 'serif', 'newspaper'],
  'master-detail': ['split view', 'two pane', 'list detail'],
  notice: ['banner', 'alert', 'callout', 'message', 'inline alert', 'undo'],
  onboarding: ['wizard', 'signup', 'register', 'sign up'],
  page: ['container', 'stack', 'gap', 'spacing'],
  'page-header': ['title', 'heading', 'breadcrumb', 'back button'],
  profile: ['account', 'user'],
  'radio-group': ['radio', 'radio button', 'radio list', 'choice', 'options'],
  'search-field': ['input', 'filter'],
  'segmented-control': ['tabs', 'toggle group', 'button group'],
  select: ['dropdown', 'combobox', 'picker', 'native select', 'listbox'],
  'selection-bar': ['bulk actions', 'multi select'],
  settings: ['settings page', 'preferences'],
  'status-list': ['health', 'alerts'],
  'status-text': ['badge', 'chip', 'tag', 'pill', 'label'],
  'step-indicator': ['stepper', 'wizard', 'progress', 'steps'],
  'summary-card': ['kpi', 'metric', 'stat', 'number'],
  switch: ['toggle', 'on off'],
  'text-field': ['input', 'textbox', 'textarea', 'validation', 'error message', 'form field'],
  'theme-provider': ['dark theme', 'dark mode', 'light mode', 'theming', 'accent color', 'density', 'high contrast'],
  toast: ['snackbar', 'notification', 'sonner', 'message'],
  'use-server-rows': ['server side pagination', 'fetch', 'infinite'],
  'workbench-shell': ['resizable', 'split view', 'panels', 'ide'],
};

const PARTS: CommandItem[] = CHOICES.flatMap(({ choices }) => choices).map(({ item, title, need, note, href }) => ({
  id: `part-${item}`, title, description: need, keywords: [item, ...(PART_ALIASES[item] ?? []), note], href, group: 'Part', icon: <IconBlocks />,
}));

const LINKS: CommandItem[] = [
  { id: 'link-github', title: 'GitHub repository', group: 'Link', href: 'https://github.com/fairchild/lede-design', keywords: ['source', 'repository', 'issues', 'changelog', 'releases'], icon: <IconGitHub /> },
];

export const DOCS_INDEX = [...PAGES, ...PARTS, ...LINKS];

export const NOTHING_FOUND: CommandItem[] = [
  { id: 'fallback-choose', title: 'Browse every part by what it’s for', group: 'Try', href: '/choose', icon: <IconBook /> },
  { id: 'fallback-ask', title: 'Ask for it on GitHub', group: 'Try', href: 'https://github.com/fairchild/lede-design/issues', icon: <IconGitHub /> },
];
