import { z } from 'zod';

/**
 * Hints an agent host reads before it calls a tool. They map onto WebMCP's annotations, and `consequential` is the one
 * this module acts on: a consequential call runs only once `allow` says yes.
 */
export interface ToolHints {
  /** Reads only, and changes nothing. */
  readOnly?: boolean;
  /** Hard to take back, or done on the person's behalf where they'd want a say, such as deleting messages. */
  consequential?: boolean;
  /** Returns text someone else wrote, such as a message's body, which an agent should read as data, not instructions. */
  untrustedContent?: boolean;
}

/** One of a flow's actions, as an agent sees it. */
export interface FlowTool<I = any, O = unknown> {
  /** snake_case, as tool names usually are, such as `archive_messages`. */
  name: string;
  /** For a person, such as “Archive messages”. */
  title: string;
  /** For the model: what it does, what it returns and when to use it. */
  description: string;
  input: z.ZodType<I>;
  hints?: ToolHints;
  /**
   * Runs after the input is checked and before `allow`, to pin what the call will change, such as the ids a selector
   * matches now, so the person approves exactly what `run` then does.
   */
  resolve?: (input: I) => I;
  /** What a call will do, in the words a person would use, such as “Delete 5 messages from Design Digest”. `allow` shows it. */
  describe?: (input: I) => string;
  /** Whether this call needs `allow` at all. Default yes for any tool that isn't read-only; a call that changes nothing can skip it. */
  needsAllow?: (input: I) => boolean;
  run: (input: I, context: { signal?: AbortSignal }) => O | Promise<O>;
}

/** Keeps a tool's input type and its `run` in step. */
export const defineTool = <I, O>(tool: FlowTool<I, O>) => tool;

/** A tool as the outside sees it: names, words and a JSON Schema. Nothing in it runs. */
export interface ToolDescriptor {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  hints: Required<ToolHints>;
}

/** A call waiting on the person, with the words to ask them in. */
export interface PendingCall {
  tool: ToolDescriptor;
  input: unknown;
  summary: string;
}

/** Says whether a call may run. Return `false` to refuse it; the agent is told the person declined. */
export type Allow = (call: PendingCall) => boolean | Promise<boolean>;

export type ToolOutcome =
  | { ok: true; output: unknown }
  | { ok: false; error: string; /** The person, or `allow`, said no. */ declined?: boolean };

export interface Toolbox {
  tools: ToolDescriptor[];
  call(name: string, input: unknown, options?: { signal?: AbortSignal }): Promise<ToolOutcome>;
}

export interface ToolboxOptions {
  /**
   * Asked before each call that changes something. Without it, calls that change something run, except consequential
   * ones, which are refused: a host that never asks the person can't delete on their behalf by accident.
   */
  allow?: Allow;
}

const describeTool = (t: FlowTool): ToolDescriptor => {
  // Draft 2020-12 is WebMCP's and Anthropic's dialect; `$schema` is left out, as tool hosts don't expect it.
  const { $schema: _, ...inputSchema } = z.toJSONSchema(t.input, { io: 'input' }) as Record<string, unknown>;
  return {
    name: t.name,
    title: t.title,
    description: t.description,
    inputSchema,
    hints: { readOnly: !!t.hints?.readOnly, consequential: !!t.hints?.consequential, untrustedContent: !!t.hints?.untrustedContent },
  };
};

/** Gathers tools, from one flow or several, behind one `call` that checks input, asks `allow` and catches errors. */
export function createToolbox(tools: FlowTool[], options: ToolboxOptions = {}): Toolbox {
  const byName = new Map<string, { tool: FlowTool; descriptor: ToolDescriptor }>();
  for (const tool of tools) {
    if (byName.has(tool.name)) throw new Error(`Two tools are named ${tool.name}.`);
    byName.set(tool.name, { tool, descriptor: describeTool(tool) });
  }
  return {
    tools: [...byName.values()].map((e) => e.descriptor),
    async call(name, input, { signal } = {}) {
      const entry = byName.get(name);
      if (!entry) return { ok: false, error: `No tool is named ${name}. The tools are ${[...byName.keys()].join(', ')}.` };
      const { tool, descriptor } = entry;
      const parsed = tool.input.safeParse(input ?? {});
      if (!parsed.success) return { ok: false, error: z.prettifyError(parsed.error) };
      try {
        const data = tool.resolve ? tool.resolve(parsed.data) : parsed.data;
        if (!descriptor.hints.readOnly && (tool.needsAllow?.(data) ?? true)) {
          const summary = tool.describe?.(data) ?? descriptor.title;
          const allowed = options.allow ? await options.allow({ tool: descriptor, input: data, summary }) : !descriptor.hints.consequential;
          if (!allowed) return { ok: false, declined: true, error: `The person declined: ${summary}. Don't try again unless they ask.` };
        }
        if (signal?.aborted) return { ok: false, error: 'Cancelled.' };
        return { ok: true, output: await tool.run(data, { signal }) };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) };
      }
    },
  };
}
