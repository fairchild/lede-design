// Opens Daybook in a browser of the harness's own and serves the agent's browser tools on this machine only, to calls
// that carry the run's token. The tools follow the Playwright MCP server's core set, as UI SDK's agent benchmark does:
// a snapshot of the accessibility tree with a ref on each element, and click, type and press on those refs, each
// answering with the new snapshot. Nothing on the page tells the agent more than a person using it would see.
import { appendFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { chromium } from '@playwright/test';

/** The four browser tools, shaped like Playwright MCP's `browser_snapshot`, `browser_click`, `browser_type` and `browser_press_key`. */
function browserTools(page) {
  const snapshot = () => page.locator('body').ariaSnapshot({ mode: 'ai' });
  // A short wait lets an action's re-render, route change or toast land before the snapshot.
  const settled = async () => {
    await page.waitForTimeout(150);
    return snapshot();
  };
  return {
    snapshot,
    async click(ref) {
      await page.locator(`aria-ref=${ref}`).click({ timeout: 3000 });
      return settled();
    },
    async type(ref, text) {
      await page.locator(`aria-ref=${ref}`).fill(text ?? '', { timeout: 3000 });
      return settled();
    },
    async press(key) {
      await page.keyboard.press(key);
      return settled();
    },
  };
}

/** What the screen holds when the agent says it's done: the demo's stores and the URL, which holds the appearance. */
export const readState = (page) =>
  page.evaluate(() => {
    const parse = (text) => {
      try {
        return JSON.parse(text ?? 'null');
      } catch {
        return null;
      }
    };
    return {
      url: location.pathname + location.search,
      demo: parse(sessionStorage.getItem('lede:demo')),
      profile: parse(localStorage.getItem('lede:profile')),
    };
  });

/**
 * @param {{ url: string, token: string, callsFile: string, viewport: { width: number, height: number }, headed?: boolean }} options
 */
export async function openScreen({ url, token, callsFile, viewport, headed = false }) {
  const browser = await chromium.launch({ headless: !headed, ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}) });
  // A new context for each run: empty storage, so every run starts from the sample data.
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  await page.goto(url);
  await page.locator('h1').first().waitFor();
  await page.waitForLoadState('networkidle');

  const tools = browserTools(page);
  const started = Date.now();
  const stats = { calls: 0, chars: 0, errors: 0, byTool: {}, done: false, state: null };

  async function answer({ tool, args = [] }) {
    const at = Date.now();
    stats.calls++;
    stats.byTool[tool] = (stats.byTool[tool] ?? 0) + 1;
    let text;
    let failed;
    if (tool === 'done') {
      // The first done ends the run's record; a second one reads the same state again.
      stats.state = await readState(page);
      stats.done = true;
      text = 'Done.';
    } else {
      try {
        if (!Object.hasOwn(tools, tool)) throw new Error(`Unknown tool ${tool}. Tools: ${[...Object.keys(tools), 'done'].join(', ')}`);
        text = await tools[tool](...args);
      } catch (error) {
        stats.errors++;
        failed = String(error?.message ?? error).split('\n')[0];
        text = JSON.stringify({ error: failed });
      }
    }
    stats.chars += text.length;
    appendFileSync(callsFile, `${JSON.stringify({ at: at - started, ms: Date.now() - at, tool, args, chars: text.length, ...(failed ? { error: failed } : {}) })}\n`);
    return text;
  }

  const server = createServer(async (request, response) => {
    if (request.headers.authorization !== `Bearer ${token}`) {
      response.writeHead(401).end('Unauthorized.');
      return;
    }
    try {
      let body = '';
      for await (const chunk of request) body += chunk;
      response.end(await answer(JSON.parse(body || '{}')));
    } catch {
      response.writeHead(400).end('Bad request.');
    }
  });
  // Any free port: runs in parallel, or beside another server, don't collide.
  await new Promise((done) => server.listen(0, '127.0.0.1', done));

  return {
    port: server.address().port,
    stats,
    page,
    async close() {
      await new Promise((done) => server.close(() => done()));
      await browser.close();
    },
  };
}
