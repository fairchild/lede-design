// Serves the benchmark's build of the demo (`dist-bench/`) for a run, and keeps the last state the page reports to POST /__state, so the
// harness can check the result after the agent stops, whichever tools it used.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };

export async function serve(root) {
  let state = null;
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    if (req.method === 'POST' && url.pathname === '/__state') {
      let body = '';
      for await (const chunk of req) body += chunk;
      try {
        const next = JSON.parse(body);
        if (!state || next.seq > state.seq) state = next;
      } catch { /* a cut-off report keeps the last good state */ }
      res.writeHead(204).end();
      return;
    }
    const path = normalize(join(root, url.pathname === '/' ? 'index.html' : url.pathname));
    if (!path.startsWith(root)) return void res.writeHead(403).end();
    try {
      const file = await readFile(path);
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(file);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    state: () => state,
    reset: () => { state = null; },
    close: () => new Promise((done) => server.close(done)),
  };
}
