// The Settings task's checks: the demo store holds the brief and sync, the profile store the profile, and the URL the
// appearance, as Daybook keeps them.
export const start = '/app';

const PERSON = { name: 'Hana Sato', email: 'hana@example.com', role: 'Product lead', bio: 'Looks after the quarterly plan and the weekly review.' };
const AXES = ['contrast', 'accent', 'shape', 'density', 'glass'];

export function check({ state }) {
  const demo = state.demo ?? {};
  const profile = state.profile ?? {};
  const params = new URLSearchParams(state.url.split('?')[1] ?? '');
  const changed = Object.entries(PERSON).filter(([k, v]) => (profile[k] ?? v) !== v).map(([k]) => k);
  return [
    { name: 'Daily brief off', pass: demo.brief?.on === false },
    { name: 'Sync off', pass: demo.sync === false },
    { name: 'Location is Porto', pass: profile.location === 'Porto', detail: profile.location },
    { name: 'Dark mode', pass: params.get('scheme') === 'dark', detail: state.url },
    { name: 'Rest of the profile unchanged', pass: changed.length === 0, detail: changed.join(', ') },
    { name: 'Rest of the appearance unchanged', pass: AXES.every((a) => !params.has(a)), detail: state.url },
    { name: 'Brief delivery unchanged', pass: (demo.brief?.delivery ?? 'morning') === 'morning' },
  ];
}
