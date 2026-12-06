import { z } from 'zod';
import { presets } from '@/components/lede/theme-provider';
import { describeAppearance, type AppearancePrefs } from '@/components/lede/flows/settings';
import { defineTool } from './core';

/** What the appearance tools read and call: AppearanceFlow's `value` and `onValueChange`. */
export interface AppearanceSource {
  value: () => AppearancePrefs;
  onValueChange: (next: AppearancePrefs) => void;
}

const changes = z
  .object({
    scheme: z.enum(['auto', 'light', 'dark']).optional().describe('auto follows the device.'),
    accent: z.enum(presets).optional(),
    shape: z.enum(['soft', 'crisp', 'square']).optional().describe('Corners, from roundest to squarest.'),
    highContrast: z.boolean().optional(),
    solidGlass: z.boolean().optional().describe('Reduce transparency.'),
    compact: z.boolean().optional().describe('Compact controls.'),
  })
  .refine((c) => Object.values(c).some((v) => v !== undefined), { message: 'Give at least one setting to change.' });

/**
 * AppearanceFlow's one callback as two tools: one to read the settings and one to change any of them at once. The flow
 * applies each change as it's made, so a call is the same as the person's own change, and their next one replaces it.
 */
export function appearanceTools(source: AppearanceSource) {
  return [
    defineTool({
      name: 'get_appearance',
      title: 'Read appearance settings',
      description: 'Returns the appearance settings and the line that sums them up, such as “Automatic · Blue · Soft corners”.',
      input: z.object({}),
      hints: { readOnly: true },
      run: () => ({ settings: source.value(), summary: describeAppearance(source.value()) }),
    }),
    defineTool({
      name: 'set_appearance',
      title: 'Change appearance',
      description: 'Changes any of the appearance settings in one step, leaving the rest as they are. Returns the new settings and their summary.',
      input: changes,
      describe: (c) => `Change appearance: ${Object.entries(c).map(([k, v]) => `${k} ${String(v)}`).join(', ')}`,
      run: (c) => {
        const next = { ...source.value(), ...Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined)) } as AppearancePrefs;
        source.onValueChange(next);
        return { settings: next, summary: describeAppearance(next) };
      },
    }),
  ];
}
