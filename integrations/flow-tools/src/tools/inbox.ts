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
  const change = (verb: 'archive' | 'delete', w: Where) => {
    const all = source.messages();
    const hit = all.filter((m) => matches(m, w));
    const missing = w.ids?.filter((id) => !all.some((m) => m.id === id)) ?? [];
    if (hit.length) source[verb](hit.map((m) => m.id));
    return {
      [verb === 'archive' ? 'archived' : 'deleted']: hit.map(row),
      ...(missing.length ? { notInInbox: missing } : {}),
      left: all.length - hit.length,
    };
  };

  const summary = (verb: string, w: Where) => {
    const hit = source.messages().filter((m) => matches(m, w));
    return `${verb} ${plural(hit.length)} ${said(w, hit)}`;
  };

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
      input: z.object({ where: target }),
      describe: ({ where: w }) => summary('Archive', w),
      run: ({ where: w }) => change('archive', w),
    }),
    defineTool({
      name: 'delete_messages',
      title: 'Delete messages',
      description:
        'Deletes every message that matches, in one step, and returns the ones deleted. The person is asked first, and may say no.',
      input: z.object({ where: target }),
      hints: { consequential: true },
      describe: ({ where: w }) => summary('Delete', w),
      run: ({ where: w }) => change('delete', w),
    }),
  ];
}
