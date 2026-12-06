#!/usr/bin/env node
// An MCP server, on stdio, that opens the demo in a headless Chromium and offers the agent exactly the tools the page
// registers with WebMCP, as a browser with WebMCP would. Usage: node mcp-flow-tools.mjs <page URL>
// It speaks the few MCP methods a client needs (initialize, tools/list, tools/call, ping), so it needs no SDK.
import { createInterface } from 'node:readline';
import { chromium } from '@playwright/test';
import { modelContextStub } from '../tests/model-context.ts';

const url = process.argv[2];
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });
const page = await browser.newPage();
await page.addInitScript(modelContextStub);
await page.goto(url);
await page.waitForFunction(() => window.__webmcp?.tools.size > 0);

const send = (msg) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n');
const listTools = () =>
  page.evaluate(() => [...window.__webmcp.tools.values()].map((t) => ({ name: t.name, title: t.title, description: t.description, inputSchema: t.inputSchema, annotations: t.annotations })));
const callTool = (name, input) =>
  page.evaluate(async ([n, i]) => {
    const tool = window.__webmcp.tools.get(n);
    if (!tool) return { isError: true, text: `No tool is named ${n}.` };
    try { return { isError: false, text: await tool.execute(i ?? {}, {}) }; } catch (e) { return { isError: true, text: e.message }; }
  }, [name, input]);

for await (const line of createInterface({ input: process.stdin })) {
  if (!line.trim()) continue;
  const { id, method, params } = JSON.parse(line);
  if (id === undefined) continue; // notifications
  try {
    if (method === 'initialize') send({ id, result: { protocolVersion: params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'daybook', version: '0.0.0' } } });
    else if (method === 'tools/list') send({ id, result: { tools: await listTools() } });
    else if (method === 'tools/call') {
      const r = await callTool(params.name, params.arguments);
      send({ id, result: { content: [{ type: 'text', text: r.text }], isError: r.isError } });
    } else if (method === 'ping') send({ id, result: {} });
    else send({ id, error: { code: -32601, message: `Unknown method ${method}` } });
  } catch (e) {
    send({ id, error: { code: -32603, message: String(e?.message ?? e) } });
  }
}
await browser.close();
