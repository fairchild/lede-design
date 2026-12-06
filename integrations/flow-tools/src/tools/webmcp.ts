import type { Toolbox } from './core';

/** The part of WebMCP's `document.modelContext` this uses, as Chrome 148 and later ship it. */
export interface ModelContext {
  registerTool(
    tool: {
      name: string;
      title?: string;
      description: string;
      inputSchema: Record<string, unknown>;
      annotations?: { readOnlyHint?: boolean; consequentialHint?: boolean; untrustedContentHint?: boolean };
      execute: (input: Record<string, unknown>, options: { signal?: AbortSignal }) => Promise<unknown>;
    },
    options?: { signal?: AbortSignal },
  ): Promise<void> | void;
}

/**
 * Registers each tool with the browser's agent through WebMCP, when the browser has it. Aborting `signal` unregisters
 * them, as WebMCP does. Returns whether there was a `document.modelContext` to register with.
 *
 * A call's result goes back as JSON text. A refusal or an error throws, so the agent sees it as a failed call. A tool
 * the browser won't register, such as one whose name another script took, is reported in the console and skipped.
 */
export function registerWebMCP(box: Toolbox, { signal }: { signal?: AbortSignal } = {}): boolean {
  const context = (document as Document & { modelContext?: ModelContext }).modelContext;
  if (!context?.registerTool) return false;
  const failed = (name: string) => (error: unknown) => console.warn(`WebMCP didn’t register ${name}:`, error);
  for (const tool of box.tools) {
    try {
      Promise.resolve(context.registerTool(
      {
        name: tool.name,
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations: { readOnlyHint: tool.hints.readOnly, consequentialHint: tool.hints.consequential, untrustedContentHint: tool.hints.untrustedContent },
        execute: async (input, options) => {
          const outcome = await box.call(tool.name, input, { signal: options?.signal });
          if (!outcome.ok) throw new Error(outcome.error);
          return JSON.stringify(outcome.output);
        },
      },
      { signal },
      )).catch(failed(tool.name));
    } catch (error) {
      failed(tool.name)(error);
    }
  }
  return true;
}
