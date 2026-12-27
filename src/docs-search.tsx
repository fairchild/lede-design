import * as React from 'react';
import { useLocation } from 'react-router';
import { CommandButton, CommandPalette, type CommandItem } from '@lede/blocks/command-palette';
import { focusLanding } from '@lede/input-modality';
import { DOCS_INDEX, NOTHING_FOUND } from '@/data/docs-index';
import { IconGear } from '@/icons';
import { LOOKS, useLook, useSetLook } from '@/look-switcher';
import { useAppearance } from '@/theme';

function useAppearanceCommands(): CommandItem[] {
  const { prefs, setPrefs } = useAppearance();
  const look = useLook();
  const setLook = useSetLook();
  return React.useMemo(() => {
    const schemeCommand = (scheme: 'auto' | 'light' | 'dark', title: string, keywords: string[] = []) => (
      { id: `mode-${scheme}`, title, keywords: ['appearance', 'theme', ...keywords], suggested: scheme !== prefs.scheme, onSelect: () => setPrefs({ ...prefs, scheme }) }
    );
    const contrastCommand = {
      id: 'contrast',
      title: prefs.highContrast ? 'Turn off increased contrast' : 'Increase contrast',
      keywords: ['high contrast', 'accessibility', 'appearance'],
      onSelect: () => setPrefs({ ...prefs, highContrast: !prefs.highContrast }),
    };
    const lookCommands = LOOKS.filter(({ id }) => id !== look).map(({ id, name }) => (
      { id: `look-${id}`, title: `Use the ${name} look`, keywords: ['theme', 'style'], onSelect: () => setLook(id) }
    ));
    return [
      schemeCommand('light', 'Use light mode'),
      schemeCommand('dark', 'Use dark mode', ['night']),
      schemeCommand('auto', 'Match the system’s mode', ['automatic']),
      contrastCommand,
      ...lookCommands,
    ].map((command) => ({ ...command, group: 'Command', icon: <IconGear /> }));
  }, [prefs, setPrefs, look, setLook]);
}

function useSectionLanding() {
  const { key, hash } = useLocation();
  const chosenHash = React.useRef('');
  React.useLayoutEffect(() => {
    const wasChosen = hash !== '' && chosenHash.current === hash;
    chosenHash.current = '';
    const heading = wasChosen ? document.getElementById(hash.slice(1)) : null;
    if (!heading) return;
    heading.tabIndex = -1;
    focusLanding(heading);
  }, [key, hash]);
  return React.useCallback((href: string) => { chosenHash.current = new URL(href, location.href).hash; }, []);
}

const OpenSearch = React.createContext<() => void>(() => {});

export function DocsSearchButton() {
  return <CommandButton label="Search docs" aria-haspopup="dialog" onClick={React.useContext(OpenSearch)} />;
}

export function DocsSearch({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const show = React.useCallback(() => setOpen(true), []);
  const commands = useAppearanceCommands();
  const landOnSection = useSectionLanding();
  const items = React.useMemo(
    () => [...DOCS_INDEX.map((item) => ({ ...item, onSelect: () => landOnSection(item.href!) })), ...commands],
    [commands, landOnSection],
  );
  return (
    <OpenSearch.Provider value={show}>
      {children}
      <CommandPalette label="Search the docs" placeholder="Pages, parts and commands" items={items} fallback={NOTHING_FOUND} open={open} onOpenChange={setOpen} />
    </OpenSearch.Provider>
  );
}
