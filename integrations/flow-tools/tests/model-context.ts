import type { Page } from '@playwright/test';

/**
 * A stand-in for WebMCP's `document.modelContext`, as Chrome 148 and later ship it: `registerTool(tool, { signal })`,
 * where aborting the signal unregisters the tool. Installed before the page's own scripts, it records what the page
 * registers, so a test or the benchmark can call each tool as a browser's agent would.
 */
export const modelContextStub = () => {
  const tools = new Map<string, { execute: (input: unknown, options: object) => Promise<unknown> }>();
  Object.defineProperty(window, '__webmcp', { value: { tools } });
  Object.defineProperty(document, 'modelContext', {
    configurable: true,
    value: {
      registerTool(tool: { name: string; execute: (input: unknown, options: object) => Promise<unknown> }, options?: { signal?: AbortSignal }) {
        tools.set(tool.name, tool);
        options?.signal?.addEventListener('abort', () => { if (tools.get(tool.name) === tool) tools.delete(tool.name); });
        return Promise.resolve();
      },
    },
  });
};

export type Called = { ok: true; value: any } | { ok: false; error: string };

/** Calls a registered tool the way a browser's agent does, and parses the JSON text it returns. */
export const callTool = (page: Page, name: string, input: unknown = {}) =>
  page.evaluate(async ([n, i]) => {
    const tool = (window as any).__webmcp.tools.get(n);
    if (!tool) return { ok: false, error: `${n} isn’t registered` } as const;
    try {
      return { ok: true, value: JSON.parse(await tool.execute(i, {})) } as const;
    } catch (e) {
      return { ok: false, error: (e as Error).message } as const;
    }
  }, [name, input] as const) as Promise<Called>;

export const toolsOn = (page: Page) =>
  page.evaluate(() => [...(window as any).__webmcp.tools.values()].map((t: any) => ({ name: t.name, annotations: t.annotations })));
