// The Worker in worker/index.ts, called in Node with an in-memory bucket and assets binding. Each case checks a route,
// the release marker, the CORS headers or the media headers through what fetch() answers and which keys it reads.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test, expect } from '@playwright/test';

test.skip(({ isMobile }) => isMobile, 'No browser: one project is enough.');

/** A path the typecheck doesn't follow: the Worker's types come from wrangler and aren't the site's. */
const WORKER = resolve('worker/index.ts');
type Handler = { fetch: (request: Request, env: unknown) => Promise<Response> };
const load = async (): Promise<Handler> => (await import(WORKER)).default;

interface Stored { body: string; contentType?: string }

const MARKDOWN = ['/overview.md', '/components.md', '/blocks/data-table.md'];

/**
 * An R2 bucket of `objects` that logs each head and get, and an assets binding that answers JSON under /r/ and keeps
 * each Request it's given.
 */
function binding(objects: Record<string, Stored> = {}, { failing = false, replaced = {} as Record<string, string> } = {}) {
  const reads: string[] = [];
  const forwarded: Request[] = [];
  const object = (key: string, range?: { offset: number; length: number }) => {
    const stored = objects[key];
    return stored && {
      body: new Response(range ? stored.body.slice(range.offset, range.offset + range.length) : stored.body).body,
      etag: `${key.length}`,
      httpEtag: `"${key.length}"`,
      httpMetadata: { contentType: stored.contentType },
      size: stored.body.length,
      uploaded: new Date('2026-01-02T03:04:05Z'),
    };
  };
  const env = {
    BUCKET: {
      head: async (key: string) => { reads.push(`head ${key}`); if (failing) throw new Error('R2 down'); return object(key); },
      get: async (key: string, options?: { range?: { offset: number; length: number }; onlyIf?: { etagMatches?: string } }) => {
        reads.push(options?.range ? `get ${key} ${options.range.offset}+${options.range.length}` : `get ${key}`);
        if (failing) throw new Error('R2 down');
        const found = object(key, options?.range);
        // A failed onlyIf answers the object's metadata with no body, as R2 does.
        if (found && options?.onlyIf?.etagMatches && options.onlyIf.etagMatches !== (replaced[key] ?? found.etag)) {
          const { body: _, ...meta } = found;
          return meta;
        }
        return found ?? null;
      },
    },
    ASSETS: {
      fetch: async (input: Request | string) => {
        const { pathname } = new URL(typeof input === 'string' ? input : input.url);
        reads.push(`asset ${pathname}`);
        if (typeof input !== 'string') forwarded.push(input);
        // The docs pages' Markdown twins; any other .md is missing, as `not_found_handling: "none"` answers.
        if (pathname.endsWith('.md')) {
          return MARKDOWN.includes(pathname)
            ? new Response(`# ${pathname}`, { headers: { 'content-type': 'text/plain; charset=utf-8' } })
            : new Response('Not found', { status: 404 });
        }
        return pathname.startsWith('/r/')
          ? new Response('{}', { headers: { 'content-type': 'application/json', etag: '"a"' } })
          : new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } });
      },
    },
  };
  return { env, reads, forwarded };
}

const ask = async (path: string, objects?: Record<string, Stored>, init?: RequestInit & { failing?: boolean; replaced?: Record<string, string> }) => {
  const { env, reads, forwarded } = binding(objects, { failing: init?.failing, replaced: init?.replaced });
  const logged = console.error;
  console.error = () => {};
  const response = await (await load()).fetch(new Request(`https://lede.test${path}`, init), env).finally(() => { console.error = logged; });
  return { response, reads, forwarded, status: response.status, header: (name: string) => response.headers.get(name) };
};

const RELEASE = { 'r/v0.4.0/registry.json': { body: '{}' }, 'r/v0.4.0/button.json': { body: '{"name":"button"}' } };

test('routes a release, next, the latest, media and the site, each to its own store and key', async () => {
  const cases: [string, string[]][] = [
    ['/r/v0.4.0/button.json', ['head r/v0.4.0/registry.json', 'get r/v0.4.0/button.json']],
    ['/r/v1.2.3-rc.1/button.json', ['head r/v1.2.3-rc.1/registry.json']],
    ['/r/v0.4.0/registry.json', ['get r/v0.4.0/registry.json']],
    ['/r/next/button.json', ['get r/next/button.json']],
    ['/r/button.json', ['asset /r/button.json']],
    ['/media/logos/lede.svg', ['get media/logos/lede.svg']],
    ['/docs/components', ['asset /']],
  ];
  for (const [path, reads] of cases) expect((await ask(path, RELEASE)).reads, path).toEqual(reads);
});

test('answers 404 without a read for a path outside the patterns', async () => {
  for (const path of ['/r/v0.4/button.json', '/r/v0.4.0/Button.json', '/r/v0.4.0/button.txt', '/r/v0.4.0/a/b.json', '/r/x/y', '/r/', '/media/', '/media/a%20b.png', '/media/a%2fb.png', '/media/a%00.png']) {
    const { status, reads } = await ask(path, RELEASE);
    expect(status, path).toBe(404);
    expect(reads, path).toEqual([]);
  }
});

// wrangler.jsonc sends a path outside /r/ and /media/ here only when no asset matches it.
test('answers 404 for a missing file and the shell for a route, with the request’s method and headers', async () => {
  for (const path of ['/nope.md', '/llms-full.txt', '/sitemap.xml', '/components.md', '/assets/index-old.js', '/a/b/c.JSON', '/.env']) {
    for (const method of ['GET', 'HEAD']) {
      const { status, reads, header, response } = await ask(path, {}, { method });
      expect(status, `${method} ${path}`).toBe(404);
      expect(reads, path).toEqual([]);
      expect(header('content-type'), path).toBe('text/plain; charset=utf-8');
      expect(header('cache-control'), path).toBe('no-store');
      if (method === 'GET') expect(await response.text(), path).toBe('Not found. The docs index is /llms.txt\n');
    }
  }
  for (const path of ['/components', '/app/inbox/m1', '/blocks/data-table/items/WI-1001', '/foo.bar/baz', '/layouts/', '/missing']) {
    const { status, reads, forwarded } = await ask(path, {}, { method: 'HEAD', headers: { 'if-none-match': '"shell"', 'sec-fetch-mode': 'navigate' } });
    expect(status, path).toBe(200);
    expect(reads, path).toEqual(['asset /']);
    expect(forwarded[0].method, path).toBe('HEAD');
    expect(forwarded[0].headers.get('if-none-match'), path).toBe('"shell"');
  }
});

test('answers a docs route with its Markdown when the request ranks text/markdown first, and says the answer varies', async () => {
  const markdown = { headers: { accept: 'text/markdown, text/html;q=0.9' } };
  for (const [path, file] of [['/', '/overview.md'], ['/components', '/components.md'], ['/blocks/data-table/', '/blocks/data-table.md']]) {
    const { status, reads, header, response } = await ask(path, {}, markdown);
    expect(status, path).toBe(200);
    expect(reads, path).toEqual([`asset ${file}`]);
    expect(await response.text(), path).toBe(`# ${file}`);
    expect(header('vary'), path).toBe('Accept');
  }
  // Ranked equal with HTML, Markdown wins: the client named it, and a browser never does.
  const tied = await ask('/components', {}, { headers: { accept: 'text/html, text/markdown' } });
  expect(tied.reads).toEqual(['asset /components.md']);
  // A route with no Markdown, such as the demo app, gets the shell after one look for it.
  const app = await ask('/app/inbox', {}, markdown);
  expect(app.reads).toEqual(['asset /app/inbox.md', 'asset /']);
  expect(await app.response.text()).toBe('<!doctype html>');
  // A browser, a client that asks for nothing, one that prefers HTML and one that refuses Markdown get the page.
  for (const accept of ['text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', '', 'text/markdown;q=0.5, text/html', 'text/markdown;q=0, */*']) {
    const { reads, header } = await ask('/components', {}, { headers: accept ? { accept } : {} });
    expect(reads, accept).toEqual(['asset /']);
    expect(header('vary'), accept).toBe('Accept');
  }
});

test('names the index a fetcher can read next in a registry 404, and nothing in a media 404', async () => {
  const registry = 'Not found. The registry index is /r/registry.json\n';
  for (const path of ['/r/', '/r/x/y', '/r/v0.4.0/missing.json', '/r/v0.5.0/button.json', '/r/next/missing.json']) {
    const { status, response, header } = await ask(path, RELEASE);
    expect(status, path).toBe(404);
    expect(await response.text(), path).toBe(registry);
    expect(header('access-control-allow-origin'), path).toBe('*');
  }
  const { env } = binding();
  env.ASSETS.fetch = async () => new Response(null, { status: 404 });
  const latest = await (await load()).fetch(new Request('https://lede.test/r/missing.json'), env);
  expect(await latest.text(), 'a missing latest item').toBe(registry);
  for (const path of ['/media/', '/media/missing.png']) expect(await (await ask(path)).response.text(), path).toBe('Not found\n');
});

test('keeps an encoded or climbing path inside the prefix the URL resolves to', async () => {
  const cases: [string, string[]][] = [
    ['/media/%2e%2e/r/v0.4.0/button.json', ['head r/v0.4.0/registry.json', 'get r/v0.4.0/button.json']],
    ['/media/../r/next/button.json', ['get r/next/button.json']],
    ['/r/v0.4.0/../../media/x.png', ['get media/x.png']],
    ['/r/next/%2E%2E/v0.4.0/button.json', ['head r/v0.4.0/registry.json', 'get r/v0.4.0/button.json']],
    ['/media/a/%2e%2e/%2e%2e/%2e%2e/etc/passwd', ['asset /']],
    ['/media/a/%2e%2e/%2e%2e/%2e%2e/etc/passwd.txt', []],
    ['/r/v0.4.0/..%2fregistry.json', []],
  ];
  for (const [path, reads] of cases) expect((await ask(path, RELEASE)).reads, path).toEqual(reads);
});

test('answers 404 for a release item until its marker exists, and then serves it as immutable', async () => {
  const before = await ask('/r/v0.4.0/button.json', { 'r/v0.4.0/button.json': RELEASE['r/v0.4.0/button.json'] });
  expect(before.status).toBe(404);
  expect(before.reads).toEqual(['head r/v0.4.0/registry.json']);
  expect(before.header('cache-control')).toBe('no-store');
  const after = await ask('/r/v0.4.0/button.json', RELEASE);
  expect(after.status).toBe(200);
  expect(await after.response.text()).toBe('{"name":"button"}');
  expect(after.header('cache-control')).toBe('public, max-age=31536000, immutable');
  expect(after.header('content-type')).toBe('application/json; charset=utf-8');
  expect(after.header('access-control-allow-origin')).toBe('*');
  expect((await ask('/r/next/button.json', { 'r/next/button.json': { body: '{}' } })).status, 'next needs no marker').toBe(200);
});

test('sends the CORS header on every registry error, and answers a preflight on registry paths', async () => {
  const errors = [
    await ask('/r/v0.4.0/missing.json', RELEASE),
    await ask('/r/v0.4/button.json'),
    await ask('/r/v0.4.0/button.json', RELEASE, { failing: true }),
    await ask('/r/v0.4.0/button.json', RELEASE, { headers: { 'if-match': '"nope"' } }),
    await ask('/r/next/button.json', {}, { method: 'POST' }),
  ];
  expect(errors.map(({ status }) => status)).toEqual([404, 404, 503, 412, 405]);
  for (const { header } of errors) expect(header('access-control-allow-origin')).toBe('*');
  const preflight = await ask('/r/v0.4.0/button.json', RELEASE, {
    method: 'OPTIONS',
    headers: { origin: 'https://example.com', 'access-control-request-method': 'GET', 'access-control-request-headers': 'if-none-match' },
  });
  expect(preflight.status).toBe(204);
  expect(preflight.reads).toEqual([]);
  expect(preflight.header('access-control-allow-origin')).toBe('*');
  expect(preflight.header('access-control-allow-methods')).toBe('GET, HEAD, OPTIONS');
  expect(preflight.header('access-control-allow-headers')).toBe('*');
  expect((await ask('/docs', {}, { method: 'OPTIONS' })).status, 'the site keeps its 405').toBe(405);
});

test('types media by its extension alone, sandboxed and unsniffed', async () => {
  const stored = { 'media/a.svg': { body: '<svg/>', contentType: 'text/html' }, 'media/b.constructor': { body: 'x' }, 'media/c.__proto__': { body: 'x' }, 'media/d.PNG': { body: 'x' } };
  const types = await Promise.all(['/media/a.svg', '/media/b.constructor', '/media/c.__proto__', '/media/d.PNG'].map(async (path) => (await ask(path, stored)).header('content-type')));
  expect(types).toEqual(['image/svg+xml', 'application/octet-stream', 'application/octet-stream', 'image/png']);
  const svg = await ask('/media/a.svg', stored);
  expect(svg.header('content-security-policy')).toMatch(/^sandbox; default-src 'none'(;|$)/);
  expect(svg.header('x-content-type-options')).toBe('nosniff');
  expect(svg.header('access-control-allow-origin')).toBeNull();
});

test('serves one range of a media file, and the whole file for a range it can’t serve as one part', async () => {
  const stored = { 'media/clip.mp4': { body: '0123456789' } };
  const cases: [string, number, string | null, string][] = [
    ['bytes=2-4', 206, 'bytes 2-4/10', '234'],
    ['bytes=7-', 206, 'bytes 7-9/10', '789'],
    ['bytes=-3', 206, 'bytes 7-9/10', '789'],
    ['bytes=8-20', 206, 'bytes 8-9/10', '89'],
    ['bytes=-20', 206, 'bytes 0-9/10', '0123456789'],
    ['bytes=0-1, 4-5', 200, null, '0123456789'],
    ['bytes=5-2', 200, null, '0123456789'],
    ['items=0-1', 200, null, '0123456789'],
    ['Bytes=1-1', 206, 'bytes 1-1/10', '1'],
  ];
  for (const [range, status, contentRange, body] of cases) {
    const { response, header } = await ask('/media/clip.mp4', stored, { headers: { range } });
    expect(response.status, range).toBe(status);
    expect(header('content-range'), range).toBe(contentRange);
    expect(header('accept-ranges'), range).toBe('bytes');
    expect(await response.text(), range).toBe(body);
  }
  const past = await ask('/media/clip.mp4', stored, { headers: { range: 'bytes=10-' } });
  expect(past.status).toBe(416);
  expect(past.header('content-range')).toBe('bytes */10');
  expect((await ask('/media/missing.mp4', stored, { headers: { range: 'bytes=0-1' } })).status).toBe(404);
  // A changed file: If-Range names another tag, so the whole file comes back.
  const changed = await ask('/media/clip.mp4', stored, { headers: { range: 'bytes=0-1', 'if-range': '"old"' } });
  expect([changed.status, await changed.response.text()]).toEqual([200, '0123456789']);
  const same = await ask('/media/clip.mp4', stored, { headers: { range: 'bytes=0-1', 'if-range': `"${'media/clip.mp4'.length}"` } });
  expect([same.status, same.reads]).toEqual([206, ['head media/clip.mp4', 'get media/clip.mp4 0+2']]);
  // A matching If-None-Match wins over the range.
  const fresh = await ask('/media/clip.mp4', stored, { headers: { range: 'bytes=0-1', 'if-none-match': `"${'media/clip.mp4'.length}"` } });
  expect([fresh.status, fresh.header('content-range')]).toEqual([304, null]);
  // …even when the range is past the end, and a failing If-Match is a 412 rather than a 416.
  const etag = `"${'media/clip.mp4'.length}"`;
  expect((await ask('/media/clip.mp4', stored, { headers: { range: 'bytes=99-', 'if-none-match': etag } })).status).toBe(304);
  expect((await ask('/media/clip.mp4', stored, { headers: { range: 'bytes=99-', 'if-match': '"other"' } })).status).toBe(412);
  // Replaced between the head and the read: the new file, whole, not a part measured on the old one.
  const swapped = await ask('/media/clip.mp4', stored, { headers: { range: 'bytes=0-1' }, replaced: { 'media/clip.mp4': 'new' } });
  expect([swapped.status, swapped.header('content-range'), await swapped.response.text()]).toEqual([200, null, '0123456789']);
  expect((await ask('/r/next/button.json', { 'r/next/button.json': { body: '{}' } }, { headers: { range: 'bytes=0-0' } })).status, 'only media').toBe(200);
});

test('keeps a release at the edge once read, and a missing one for a minute; next and media aren’t kept', async () => {
  const stored = new Map<string, Response>();
  const keys: string[] = [];
  (globalThis as { caches?: unknown }).caches = {
    default: {
      match: async (request: Request) => stored.get(request.url)?.clone(),
      put: async (request: Request, response: Response) => { keys.push(new URL(request.url).pathname); stored.set(request.url, response); },
    },
  };
  try {
    const first = await ask('/r/v0.4.0/button.json', RELEASE);
    expect(await first.response.text()).toBe('{"name":"button"}');
    await new Promise((settled) => setTimeout(settled));
    const again = await ask('/r/v0.4.0/button.json', RELEASE, { headers: { 'if-none-match': `"${'r/v0.4.0/button.json'.length}"` } });
    expect([again.status, again.reads]).toEqual([304, []]);
    const body = await ask('/r/v0.4.0/button.json', RELEASE);
    expect([body.status, await body.response.text(), body.header('cache-control'), body.reads]).toEqual([200, '{"name":"button"}', 'public, max-age=31536000, immutable', []]);

    const missing = await ask('/r/v9.0.0/button.json', RELEASE);
    expect([missing.status, missing.reads]).toEqual([404, ['head r/v9.0.0/registry.json']]);
    await new Promise((settled) => setTimeout(settled));
    expect(stored.get('https://lede.test/r/v9.0.0/button.json')?.headers.get('cache-control')).toBe('public, max-age=60');
    const still = await ask('/r/v9.0.0/button.json', RELEASE);
    expect([still.status, still.reads, still.header('cache-control')]).toEqual([404, [], 'no-store']);
    expect(await still.response.text()).toBe('Not found. The registry index is /r/registry.json\n');

    await ask('/r/next/button.json', { 'r/next/button.json': { body: '{}' } });
    await ask('/media/a.png', { 'media/a.png': { body: 'x' } });
    await new Promise((settled) => setTimeout(settled));
    expect(keys).toEqual(['/r/v0.4.0/button.json', '/r/v9.0.0/button.json']);
  } finally {
    delete (globalThis as { caches?: unknown }).caches;
  }
});

test('sends public/_headers’ security headers on every answer the Worker writes', async () => {
  const block = readFileSync('public/_headers', 'utf8').split(/\n\s*\n/).find((part) => part.split('\n').some((line) => line === '/*'))!;
  const expected = Object.fromEntries(block.split('\n').filter((line) => /^\s+\S/.test(line)).map((line) => {
    const [name, ...value] = line.trim().split(':');
    return [name!.toLowerCase(), value.join(':').trim()];
  }));
  expect(Object.keys(expected)).toEqual(['x-content-type-options', 'referrer-policy', 'permissions-policy']);
  const answers = [
    await ask('/r/v0.4.0/button.json', RELEASE),
    await ask('/r/button.json'),
    await ask('/media/a.png', { 'media/a.png': { body: 'x' } }),
    await ask('/media/a.png', { 'media/a.png': { body: 'xy' } }, { headers: { range: 'bytes=0-0' } }),
    await ask('/components'),
    await ask('/components', {}, { headers: { accept: 'text/markdown' } }),
    await ask('/nope.md'),
    await ask('/r/v0.4.0/button.json', RELEASE, { failing: true }),
  ];
  for (const { response, header } of answers) {
    for (const [name, value] of Object.entries(expected)) expect(header(name), `${response.url || response.status} ${name}`).toBe(value);
  }
});

test('serves a release’s no-build files with their own types, behind the same marker, and the latest from the build', async () => {
  const stored = { ...RELEASE, 'r/v0.4.0/lede.css': { body: '.ld-theme{}' }, 'r/v0.4.0/lede.js': { body: 'window.Lede={}' }, 'r/v0.4.0/html.md': { body: '# Lede' } };
  const types: [string, string][] = [
    ['/r/v0.4.0/lede.css', 'text/css; charset=utf-8'],
    ['/r/v0.4.0/lede.js', 'text/javascript; charset=utf-8'],
    // Markdown as plain text, as the site serves its own: a fetch tool that reads text/markdown as HTML drops the code.
    ['/r/v0.4.0/html.md', 'text/plain; charset=utf-8'],
  ];
  for (const [path, type] of types) {
    const { status, header, reads } = await ask(path, stored);
    expect(status, path).toBe(200);
    expect(header('content-type'), path).toBe(type);
    expect(header('cache-control'), path).toBe('public, max-age=31536000, immutable');
    expect(header('access-control-allow-origin'), path).toBe('*');
    expect(header('x-content-type-options'), path).toBe('nosniff');
    expect(reads[0], path).toBe('head r/v0.4.0/registry.json');
  }
  expect((await ask('/r/v0.4.0/lede.css', { 'r/v0.4.0/lede.css': stored['r/v0.4.0/lede.css'] })).status, 'no marker, no file').toBe(404);
  for (const path of ['/r/v0.4.0/lede.html', '/r/v0.4.0/lede.CSS', '/r/v0.4.0/lede.mjs']) expect((await ask(path, stored)).reads, path).toEqual([]);
  // A script under /media/ stays bytes, so a page on this origin can't run it.
  expect((await ask('/media/x.js', { 'media/x.js': { body: 'alert(1)' } })).header('content-type')).toBe('application/octet-stream');

  const { env } = binding();
  env.ASSETS.fetch = async (input: Request | string) => {
    const { pathname } = new URL(typeof input === 'string' ? input : input.url);
    if (pathname === '/r/lede.css') return new Response('.ld-theme{}', { headers: { 'content-type': 'text/css', etag: '"c"' } });
    return new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } });
  };
  const worker = await load();
  const latest = await worker.fetch(new Request('https://lede.test/r/lede.css'), env);
  expect(latest.status).toBe(200);
  expect(latest.headers.get('content-type')).toBe('text/css; charset=utf-8');
  expect(latest.headers.get('access-control-allow-origin')).toBe('*');
  const missing = await worker.fetch(new Request('https://lede.test/r/missing.js'), env);
  expect(missing.status, 'a page in place of a missing file is a 404').toBe(404);
});
