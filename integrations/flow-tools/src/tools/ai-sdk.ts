import { jsonSchema, tool, type ToolSet } from 'ai';
import type { Toolbox, ToolDescriptor } from './core';

/**
 * For the server: the tools as the AI SDK declares them, with no `execute`, so `streamText` sends each call to the
 * browser instead of running it. The descriptors can come from the client with each request, as `box.tools`, since
 * only the page knows which flows are on screen.
 */
export function declareTools(tools: ToolDescriptor[]): ToolSet {
  return Object.fromEntries(
    tools.map((t) => [t.name, tool({ title: t.title, description: t.description, inputSchema: jsonSchema(t.inputSchema) })]),
  );
}

/** The part of `useChat`'s helpers this needs. */
type AddToolOutput = (
  result: { tool: string; toolCallId: string } & ({ output: unknown } | { state: 'output-error'; errorText: string }),
) => void | PromiseLike<void>;

/**
 * For the browser: an `onToolCall` for `useChat` that runs each call on the page and hands back its output. Pair it with
 * `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls`, so the model reads the result and goes on.
 * A call for a tool that isn't in the box is left alone, for another handler.
 */
export function onToolCall(box: Toolbox, addToolOutput: () => AddToolOutput) {
  const names = new Set(box.tools.map((t) => t.name));
  return async ({ toolCall }: { toolCall: { toolName: string; toolCallId: string; input: unknown; dynamic?: boolean } }) => {
    if (!names.has(toolCall.toolName)) return;
    // `call` reports its own errors as outcomes, so every call gets an output and the chat never waits on one.
    const outcome = await box.call(toolCall.toolName, toolCall.input);
    const base = { tool: toolCall.toolName, toolCallId: toolCall.toolCallId };
    // Not awaited, as the AI SDK asks: awaiting it inside onToolCall can deadlock the chat.
    void addToolOutput()(outcome.ok ? { ...base, output: outcome.output } : { ...base, state: 'output-error', errorText: outcome.error });
  };
}
