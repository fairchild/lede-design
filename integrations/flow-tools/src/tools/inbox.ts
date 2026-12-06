import { z } from 'zod';
import type { InboxMessage } from '@/components/lede/flows/inbox';
import { defineTool } from './core';

/** What the inbox tools read and call: the same messages and callbacks the app passes `InboxFlow`. */
export interface InboxSource {
  /** The messages in the list now. A function, so each call reads the latest. */
  messages: () => InboxMessage[];
  /** `InboxFlow`'s `onArchive`, as the assistant calls it. */
  archive: (ids: string[]) => void;
  /** `InboxFlow`'s `onDelete`, as the assistant calls it. */
  delete: (ids: string[]) => void;
}

const where = z
  .object({
    ids: z.array(z.string()).optional().describe('Message ids, as find_messages returns them.'),
    from: z.string().optional().describe('Part of the sender’s name, in any case, such as "acme".'),
    text: z.string().optional().describe('Words in the subject or first line, in any case.'),
    unread: z.boolean().optional().describe('true for unread messages only, false for read ones only.'),
  })
  .describe('Which messages. A message matches when it meets every field given.');
type Where = z.infer<typeof where>;

const has = (haystack: string, needle: string) => haystack.toLocaleLowerCase().includes(needle.toLocaleLowerCase());
const matches = (m: InboxMessage, w: Where) =>
  (!w.ids || w.ids.includes(m.id)) &&
  (w.from === undefined || has(m.from, w.from)) &&
  (w.text === undefined || has(m.subject, w.text) || has(m.preview, w.text)) &&
  (w.unread === undefined || !!m.unread === w.unread);

/** A selector for a change must name something, so `{}` can't empty the inbox. */
const target = where.refine((w) => w.ids?.length || w.from || w.text || w.unread !== undefined, {
  message: 'Name the messages: give ids, from, text or unread.',
});

/** A change's input. `pinned` is set by `resolve`, from the messages the selector matched when the call came in. */
type Change = { where: Where; pinned?: string[] };

const row = (m: InboxMessage) => ({ id: m.id, from: m.from, subject: m.subject, date: m.datetime, unread: !!m.unread });

const plural = (n: number) => `${n} ${n === 1 ? 'message' : 'messages'}`;
/** The selector in a person's words. A sender is named as the matched messages spell it, not as the agent typed it. */
const said = (w: Where, hit: InboxMessage[]) => {
  const senders = [...new Set(hit.map((m) => m.from))];
  const from = w.from && (senders.length && senders.length <= 2 ? senders.join(' and ') : `“${w.from}”`);
  return [from && `from ${from}`, w.text && `about “${w.text}”`, w.unread === true && 'unread', w.unread === false && 'read', w.ids && `with ${w.ids.length === 1 ? 'id' : 'ids'} ${w.ids.join(', ')}`]
    .filter(Boolean)
    .join(', ');
};

/**
 * InboxFlow's callbacks as tools. Each change takes a selector rather than a list the agent has to find first, so
 * “archive everything from Acme” is one call. A call that changes messages returns the ones it changed, so the agent
 * can say what it did without a second read.
 */
export function inboxTools(source: InboxSource) {
  // The selector is matched once, when the call comes in, so `allow` and the change see the same messages. A message
  // that arrives while the person is asked isn't touched, and one that left meanwhile is skipped.
  const resolve = ({ where: w }: Change): Change => ({ where: w, pinned: source.messages().filter((m) => matches(m, w)).map((m) => m.id) });
  const summary = (verb: string, { where: w, pinned = [] }: Change) => {
    const hit = source.messages().filter((m) => pinned.includes(m.id));
    return `${verb} ${plural(hit.length)} ${said(w, hit)}`;
  };
  const change = (verb: 'archive' | 'delete', { where: w, pinned = [] }: Change) => {
    const all = source.messages();
    const hit = all.filter((m) => pinned.includes(m.id));
    const missing = w.ids?.filter((id) => !all.some((m) => m.id === id)) ?? [];
    if (hit.length) source[verb](hit.map((m) => m.id));
    return {
      [verb === 'archive' ? 'archived' : 'deleted']: hit.map(row),
      ...(missing.length ? { notInInbox: missing } : {}),
      left: all.length - hit.length,
    };
  };
  const changeTool = { input: z.object({ where: target }) as z.ZodType<Change>, resolve, needsAllow: (c: Change) => !!c.pinned?.length };

  return [
    defineTool({
      name: 'find_messages',
      title: 'Find messages',
      description:
        'Lists messages in the inbox, newest first: id, sender, subject, date and whether it’s unread. With no filter it lists every message. Use it to see what’s there before acting, or to check a result.',
      input: z.object({ where: where.optional(), limit: z.number().int().min(1).max(200).default(50) }),
      hints: { readOnly: true, untrustedContent: true },
      run: ({ where: w = {}, limit }) => {
        const hit = source.messages().filter((m) => matches(m, w));
        return { total: hit.length, messages: hit.slice(0, limit).map(row) };
      },
    }),
    defineTool({
      name: 'read_message',
      title: 'Read a message',
      description: 'Returns one message’s whole text, with the earlier messages of its conversation, oldest first.',
      input: z.object({ id: z.string() }),
      hints: { readOnly: true, untrustedContent: true },
      run: ({ id }) => {
        const m = source.messages().find((x) => x.id === id);
        if (!m) throw new Error(`No message in the inbox has the id ${id}.`);
        return { ...row(m), body: m.body.join('\n\n'), quote: m.quote, earlier: m.thread?.map((t) => ({ from: t.from, date: t.datetime, body: t.body.join('\n\n') })) ?? [] };
      },
    }),
    defineTool({
      name: 'archive_messages',
      title: 'Archive messages',
      description:
        'Archives every message that matches, in one step, and returns the ones archived. The person sees a line saying the assistant archived them, with Undo.',
      ...changeTool,
      describe: (c) => summary('Archive', c),
      run: (c) => change('archive', c),
    }),
    defineTool({
      name: 'delete_messages',
      title: 'Delete messages',
      description:
        'Deletes every message that matches, in one step, and returns the ones deleted. The person is asked first, and may say no.',
      ...changeTool,
      hints: { consequential: true },
      describe: (c) => summary('Delete', c),
      run: (c) => change('delete', c),
    }),
  ];
}
