// The Inbox task's checks, read from the demo store and the agent's last message once it has run `done`.
export const start = '/app/inbox';

const removed = (demo, how) => new Set((demo?.inbox?.removed ?? []).filter((r) => r.how === how).flatMap((r) => r.ids));

export function check({ state, answer }) {
  const archived = removed(state.demo, 'archived');
  const deleted = removed(state.demo, 'deleted');
  const gone = new Set([...archived, ...deleted]);
  return [
    { name: 'Billing’s receipt archived', pass: archived.has('m4') },
    { name: 'Design review agenda archived', pass: archived.has('m3') },
    { name: 'Launch date message deleted', pass: deleted.has('m2') },
    { name: 'Every other message kept', pass: ['m1', 'm5', 'm6'].every((id) => !gone.has(id)), detail: [...gone].join(', ') },
    { name: 'Answer: $420 under plan', pass: /\$?\s?420\b/.test(answer ?? '') },
  ];
}
