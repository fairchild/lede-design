import { describe, expect, it, vi } from 'vitest';
import { generateText } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import type { InboxMessage } from '@/components/lede/flows/inbox';
import { createToolbox, type Allow } from '../src/tools/core';
import { inboxTools } from '../src/tools/inbox';
import { appearanceTools } from '../src/tools/appearance';
import { declareTools } from '../src/tools/ai-sdk';
import { initialAppearance, initialMessages } from '../src/data';

/** An inbox the tools change, as the app's store does. */
function inbox(allow?: Allow) {
  let messages: InboxMessage[] = [...initialMessages];
  const archived: string[][] = [];
  const deleted: string[][] = [];
  const box = createToolbox(
    inboxTools({
      messages: () => messages,
      archive: (ids) => { archived.push(ids); messages = messages.filter((m) => !ids.includes(m.id)); },
      delete: (ids) => { deleted.push(ids); messages = messages.filter((m) => !ids.includes(m.id)); },
    }),
    { allow },
  );
  return { box, archived, deleted, ids: () => messages.map((m) => m.id), add: (m: InboxMessage) => { messages = [m, ...messages]; } };
}

describe('the toolbox', () => {
  it('describes each tool with a JSON Schema and its hints', () => {
    const { box } = inbox();
    expect(box.tools.map((t) => t.name)).toEqual(['find_messages', 'read_message', 'archive_messages', 'delete_messages']);
    const del = box.tools.find((t) => t.name === 'delete_messages')!;
    expect(del.hints).toEqual({ readOnly: false, consequential: true, untrustedContent: false });
    expect(del.inputSchema).toMatchObject({ type: 'object', required: ['where'], properties: { where: { type: 'object' } } });
    expect(del.inputSchema).not.toHaveProperty('$schema');
    expect(box.tools.find((t) => t.name === 'find_messages')!.hints).toMatchObject({ readOnly: true, untrustedContent: true });
  });

  it('archives every match in one call and returns what it changed', async () => {
    const { box, archived, ids } = inbox();
    const out = await box.call('archive_messages', { where: { from: 'acme' } });
    expect(out).toEqual({
      ok: true,
      output: expect.objectContaining({ archived: expect.arrayContaining([expect.objectContaining({ id: 'm2', from: 'Acme Supplies' })]), left: 14 }),
    });
    expect(archived).toEqual([['m2', 'm5', 'm9', 'm15']]);
    expect(ids()).not.toContain('m2');
  });

  it('matches on every field given', async () => {
    const { box } = inbox();
    const out = await box.call('find_messages', { where: { from: 'weekly', text: 'five things', unread: true } });
    expect(out).toEqual({ ok: true, output: { total: 1, messages: [expect.objectContaining({ id: 'm3' })] } });
  });

  it('refuses a change that names no messages, and input of the wrong shape', async () => {
    const { box, archived } = inbox();
    expect(await box.call('archive_messages', { where: {} })).toEqual({ ok: false, error: expect.stringContaining('Name the messages') });
    expect(await box.call('archive_messages', { from: 'acme' })).toEqual({ ok: false, error: expect.stringContaining('where') });
    expect(await box.call('snooze_messages', {})).toEqual({ ok: false, error: expect.stringContaining('find_messages, read_message') });
    expect(archived).toEqual([]);
  });

  it('says which ids it didn’t find', async () => {
    const { box } = inbox();
    expect(await box.call('archive_messages', { where: { ids: ['m1', 'm404'] } })).toMatchObject({ ok: true, output: { notInInbox: ['m404'], left: 17 } });
  });

  it('refuses a consequential call when nothing can ask the person', async () => {
    const { box, deleted } = inbox();
    const out = await box.call('delete_messages', { where: { from: 'digest' } });
    expect(out).toMatchObject({ ok: false, declined: true });
    expect(deleted).toEqual([]);
  });

  it('asks allow before a change, in words a person reads, and never before a read', async () => {
    const allow = vi.fn<Allow>(() => false);
    const { box, deleted } = inbox(allow);
    await box.call('find_messages', {});
    expect(allow).not.toHaveBeenCalled();
    const out = await box.call('delete_messages', { where: { from: 'Design Digest' } });
    expect(allow).toHaveBeenCalledWith(expect.objectContaining({ summary: 'Delete 2 messages from Design Digest' }));
    expect(out).toEqual({ ok: false, declined: true, error: expect.stringContaining('The person declined: Delete 2 messages from Design Digest') });
    expect(deleted).toEqual([]);
    allow.mockReturnValue(true);
    expect(await box.call('delete_messages', { where: { from: 'Design Digest' } })).toMatchObject({ ok: true });
    expect(deleted).toEqual([['m6', 'm13']]);
  });

  it('changes only what the person was asked about, even when a match arrives while they decide', async () => {
    let inbox_: ReturnType<typeof inbox>;
    const allow = vi.fn<Allow>(() => {
      inbox_.add({ ...initialMessages[5], id: 'm19', subject: 'Issue 113' });
      return true;
    });
    inbox_ = inbox(allow);
    expect(await inbox_.box.call('delete_messages', { where: { from: 'digest' } })).toMatchObject({ ok: true, output: { deleted: [{ id: 'm6' }, { id: 'm13' }] } });
    expect(inbox_.deleted).toEqual([['m6', 'm13']]);
    expect(inbox_.ids()).toContain('m19');
  });

  it('doesn’t ask about a change that matches nothing', async () => {
    const allow = vi.fn<Allow>(() => false);
    const { box } = inbox(allow);
    expect(await box.call('delete_messages', { where: { from: 'nobody' } })).toEqual({ ok: true, output: { deleted: [], left: 18 } });
    expect(allow).not.toHaveBeenCalled();
  });

  it('reports an allow that throws as a failed call', async () => {
    const { box } = inbox(() => { throw new Error('The dialog went away.'); });
    expect(await box.call('delete_messages', { where: { ids: ['m1'] } })).toEqual({ ok: false, error: 'The dialog went away.' });
  });

  it('reports an error a tool throws as a failed call', async () => {
    const { box } = inbox();
    expect(await box.call('read_message', { id: 'm404' })).toEqual({ ok: false, error: 'No message in the inbox has the id m404.' });
  });

  it('changes only the appearance settings given', async () => {
    let value = initialAppearance;
    const box = createToolbox(appearanceTools({ value: () => value, onValueChange: (v) => { value = v; } }));
    expect(await box.call('set_appearance', {})).toMatchObject({ ok: false });
    expect(await box.call('set_appearance', { scheme: 'dark', accent: 'teal' })).toEqual({
      ok: true,
      output: { settings: { ...initialAppearance, scheme: 'dark', accent: 'teal' }, summary: 'Dark · Teal · Soft corners' },
    });
    expect(await box.call('set_appearance', { accent: 'purple' })).toMatchObject({ ok: false });
  });
});

describe('the AI SDK', () => {
  it('hands the model each tool’s schema, and leaves the call for the browser to run', async () => {
    const { box, archived } = inbox();
    const model = new MockLanguageModelV4({
      doGenerate: async () => ({
        content: [{ type: 'tool-call', toolCallId: 'call-1', toolName: 'archive_messages', input: JSON.stringify({ where: { from: 'Acme' } }) }],
        finishReason: { unified: 'tool-calls', raw: undefined },
        usage: { inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 5, text: 5, reasoning: undefined } },
        warnings: [],
      }),
    });
    const result = await generateText({ model, tools: declareTools(box.tools), prompt: 'Archive everything from Acme.' });
    const sent = model.doGenerateCalls[0].tools ?? [];
    expect(sent.map((t) => t.name)).toEqual(box.tools.map((t) => t.name));
    expect(sent.find((t) => t.name === 'archive_messages')).toMatchObject({ inputSchema: box.tools[2].inputSchema });
    expect(result.toolCalls).toEqual([expect.objectContaining({ toolName: 'archive_messages', input: { where: { from: 'Acme' } } })]);
    expect(result.toolResults).toEqual([]);
    expect(archived).toEqual([]);
  });
});
