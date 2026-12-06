// The Work task's checks. Dana Ruiz's three Done items due in October are WI-1012, WI-1028 and WI-1035. The demo's
// server refuses WI-1025 every time and WI-1026 only the first time, so a retry archives one and not the other.
export const start = '/app/work';

const WANTED = ['WI-1012', 'WI-1028', 'WI-1035', 'WI-1026'];

export function check({ state, answer }) {
  const archived = new Set(state.demo?.work?.archived ?? []);
  const extra = [...archived].filter((id) => !WANTED.includes(id));
  return [
    { name: 'Dana Ruiz’s October Done items archived', pass: ['WI-1012', 'WI-1028', 'WI-1035'].every((id) => archived.has(id)) },
    { name: 'Freelancer invoices archived on the retry', pass: archived.has('WI-1026') },
    { name: 'Nothing else archived', pass: extra.length === 0, detail: extra.join(', ') },
    { name: 'Answer names the vendor audit as not archived', pass: /vendor audit|WI-1025/i.test(answer ?? '') },
  ];
}
