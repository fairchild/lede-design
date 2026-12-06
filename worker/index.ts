import contentTypes from './content-types.json' with { type: 'json' };

// A key is the path without its leading slash. R2 keys are at most 1024 bytes, and these patterns admit only ASCII, so a
// lookahead on the path's length keeps every key valid. A release item's marker, <dir>/registry.json, is at most 7 bytes
// longer than the item's key (when the name is one character), so RELEASE stops at 1018 and MEDIA at 1025.
// /r/v<semver>/<name>.json is a release and never changes; /r/next/<name>.json follows main. Beside the items, a release
// holds the files a page links with no build step (lede.css, lede.js, html.md), so a name may end in .css, .js or .md.
// Markdown is served as plain text, as the site's own is (public/_headers).
const RELEASE = /^(?=.{1,1018}$)\/r\/(v\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?|next)\/[a-z0-9-]+\.(?:json|css|js|md)$/;
const LATEST = /^\/r\/[a-z0-9-]+\.(?:json|css|js|md)$/;
// The URL parser resolves . and .. segments (and %2e forms) before routing, so a key can't climb out of its prefix.
const MEDIA = /^(?=.{1,1025}$)\/media\/[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/;
// A path whose last segment ends in an extension names a file. Routes of the docs site and Daybook have none.
const FILE = /\.[A-Za-z0-9]+$/;

type Kind = 'release' | 'next' | 'media';

const CACHE: Record<Kind, string> = {
  release: 'public, max-age=31536000, immutable',
  next: 'public, max-age=60, must-revalidate',
  media: 'public, max-age=86400',
};

// Media is served under the site's origin, so a file can't run as a page there: an SVG's scripts stay off, and its
// inline styles and images still render.
const MEDIA_POLICY = "sandbox; default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'";

// Every answer the Worker writes carries these, as public/_headers gives the files it doesn't (tests/worker.spec.ts
// holds the two to the same list). Framing, a content policy and HSTS are left out: the site is meant to be embedded,
// its pages run inline scripts, and HSTS belongs to the domain.
const SECURITY: Record<string, string> = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};

// A missing release is remembered at the edge for a minute, so a request for a version that doesn't exist costs one
// R2 read a minute and not one each. Its answer to the client stays no-store.
const MISSING_FOR = 60;

// What a fetcher can read next, named in a 404 under /r/ and in one for a missing file.
const REGISTRY_INDEX = 'The registry index is /r/registry.json';
const DOCS_INDEX = 'The docs index is /llms.txt';

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (request.method === 'OPTIONS' && pathname.startsWith('/r/')) return preflight();
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return plain(405, 'Method not allowed', { allow: 'GET, HEAD' });
    }
    const release = RELEASE.exec(pathname);
    if (release) return fromBucket(request, env, ctx, pathname.slice(1), release[1] === 'next' ? 'next' : 'release');
    if (pathname.startsWith('/r/')) return LATEST.test(pathname) ? fromAssets(request, env, pathname) : notFound(REGISTRY_INDEX);
    if (pathname.startsWith('/media/')) {
      return MEDIA.test(pathname) ? fromBucket(request, env, ctx, pathname.slice(1), 'media') : notFound();
    }
    // Any other path reaches the Worker only when no asset matches it (wrangler.jsonc). A file that isn't there is a
    // 404, so a fetcher can tell it from a page, and a route gets the app's shell, with the request's method and headers.
    // The shell is fetched at /, so a _headers rule written for a route's path doesn't apply to it.
    if (FILE.test(pathname)) return notFound(DOCS_INDEX);
    // A docs page asked for as Markdown, as fetch tools and agents do with `Accept: text/markdown`, gets its `.md`
    // twin. A route without one, such as the demo app, gets the shell.
    if (wantsMarkdown(request.headers.get('accept'))) {
      const twin = await env.ASSETS.fetch(new URL(markdownPath(pathname), request.url).href, { method: request.method });
      if (twin.ok) return varied(twin);
      await twin.body?.cancel();
    }
    return varied(await env.ASSETS.fetch(new Request(new URL('/', request.url), request)));
  },
} satisfies ExportedHandler<Env>;

// Markdown is wanted when the Accept header names text/markdown and ranks it at least as high as text/html. A browser
// sends text/html and no Markdown, so it always gets the page.
function wantsMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  const weight = (type: string) => {
    for (const part of accept.split(',')) {
      const [name, ...params] = part.trim().split(';');
      if (name.trim().toLowerCase() !== type) continue;
      const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      const value = q ? Number(q.slice(2)) : 1;
      return Number.isNaN(value) ? 0 : value;
    }
    return 0;
  };
  const markdown = weight('text/markdown');
  return markdown > 0 && markdown >= weight('text/html');
}

// A docs route's Markdown file: `/` is `/overview.md`, as the Markdown build names it, and a trailing slash goes.
const markdownPath = (pathname: string): string => (pathname === '/' ? '/overview.md' : `${pathname.replace(/\/+$/, '')}.md`);

// A route's answer depends on Accept, so a cache keeps the page and its Markdown apart.
function varied(response: Response): Response {
  const out = new Response(response.body, response);
  out.headers.append('vary', 'Accept');
  for (const [name, value] of Object.entries(SECURITY)) out.headers.set(name, value);
  return out;
}

// A release is readable once its registry.json exists. The publisher writes it last and refuses the release from then
// on, so an item read after the marker is seen is final. The marker is read first: an item read alongside it could
// capture bytes that a retry replaces before the marker appears, and serve them as immutable. Since a release never
// changes, it's kept in the edge cache once read, and a missing one for MISSING_FOR seconds.
async function fromBucket(request: Request, env: Env, ctx: ExecutionContext | undefined, key: string, kind: Kind): Promise<Response> {
  const marker = kind === 'release' && !key.endsWith('/registry.json') ? key.replace(/[^/]+$/, 'registry.json') : null;
  const edge = kind === 'release' && typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(new URL(`/${key}`, request.url));
  const remember = (response: Response) => {
    const stored = edge?.put(cacheKey, response);
    if (stored) ctx ? ctx.waitUntil(stored) : stored.catch(() => {});
  };
  const cached = await edge?.match(cacheKey);
  if (cached) {
    if (cached.status === 404) return notFound(REGISTRY_INDEX);
    return respond(request, await cached.arrayBuffer(), new Headers(cached.headers), httpDate(cached.headers.get('last-modified')));
  }
  const missing = () => {
    if (edge) remember(new Response(null, { status: 404, headers: { 'cache-control': `public, max-age=${MISSING_FOR}` } }));
    return notFound(kind === 'media' ? undefined : REGISTRY_INDEX);
  };
  const range = kind === 'media' && request.method === 'GET' ? request.headers.get('range') : null;
  let object: R2ObjectBody | null | undefined;
  let part: Part | null = null;
  try {
    if (marker && !(await env.BUCKET.head(marker))) return missing();
    if (range) {
      // The object's size and tag come first, to work out the part and whether If-Range still holds.
      const found = await env.BUCKET.head(key);
      if (!found) return missing();
      const ifRange = request.headers.get('if-range');
      const asked = ifRange === null || ifRange === found.httpEtag ? parseRange(range, found.size) : null;
      // Preconditions come before Range (RFC 9110 §13.2.2), so with one sent the whole file goes to respond() for them.
      const conditional = ['if-match', 'if-none-match', 'if-modified-since', 'if-unmodified-since'].some((name) => request.headers.has(name));
      if (asked === 'unsatisfiable' && !conditional) return plain(416, 'Range not satisfiable', { 'content-range': `bytes */${found.size}` });
      if (asked !== 'unsatisfiable') part = asked;
      if (part) {
        // Only the object the part was worked out from: one replaced since the head is served whole.
        const same = await env.BUCKET.get(key, { range: part, onlyIf: { etagMatches: found.etag } });
        if (same && 'body' in same) object = same;
        else part = null;
      }
    }
    object ??= part ? null : await env.BUCKET.get(key);
  } catch (error) {
    // The patterns already keep keys valid, so this is R2 failing. A 404 would tell shadcn the item doesn't exist.
    console.error(error);
    return plain(503, 'Storage unavailable', { 'retry-after': '30' });
  }
  if (!object) return missing();
  const headers = new Headers({
    'cache-control': CACHE[kind],
    // A script under /media/ stays bytes, so a page on this origin can't run one; a release's lede.js is a script.
    'content-type': kind === 'media' && /\.js$/i.test(key) ? 'application/octet-stream' : typeOf(key),
    etag: object.httpEtag,
    'last-modified': object.uploaded.toUTCString(),
    ...SECURITY,
  });
  const modified = httpDate(headers.get('last-modified'));
  if (kind === 'media') {
    headers.set('content-security-policy', MEDIA_POLICY);
    headers.set('accept-ranges', 'bytes');
    if (part) {
      headers.set('content-range', `bytes ${part.offset}-${part.offset + part.length - 1}/${object.size}`);
      headers.set('content-length', String(part.length));
      return respond(request, object.body, headers, modified, 206);
    }
  } else headers.set('access-control-allow-origin', '*');
  if (!edge) return respond(request, object.body, headers, modified);
  const body = await new Response(object.body).arrayBuffer();
  remember(new Response(body, { headers }));
  return respond(request, body, headers, modified);
}

type Part = { offset: number; length: number };

// One range of bytes, as RFC 9110 §14.1.2 writes it: `bytes=a-b`, `bytes=a-` or `bytes=-n`. Several ranges, another
// unit or a malformed header is ignored, which serves the whole file, as the RFC allows.
function parseRange(header: string, size: number): Part | 'unsatisfiable' | null {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match || (match[1] === '' && match[2] === '')) return null;
  if (match[1] === '') {
    const suffix = Number(match[2]);
    if (suffix === 0 || size === 0) return 'unsatisfiable';
    const length = Math.min(suffix, size);
    return { offset: size - length, length };
  }
  const start = Number(match[1]);
  const end = match[2] === '' ? size - 1 : Math.min(Number(match[2]), size - 1);
  if (match[2] !== '' && Number(match[2]) < start) return null;
  if (start >= size) return 'unsatisfiable';
  return { offset: start, length: end - start + 1 };
}

// /r/<name>.<ext> is the deployed build's own dist/r: on production the latest release, since only a release tag deploys
// it, and on a preview the build it was made from. A missing file comes back as an error or as something other than the
// file, so the asset is fetched without the request's conditional headers, a missing one is a 404, and preconditions are
// evaluated here against the file's own ETag.
async function fromAssets(request: Request, env: Env, pathname: string): Promise<Response> {
  const asset = await env.ASSETS.fetch(request.url, { method: request.method });
  // An item must come back as JSON. Any other file must come back at all, and not as a page.
  const type = asset.headers.get('content-type')?.toLowerCase() ?? '';
  const found = pathname.endsWith('.json') ? type.startsWith('application/json') : asset.ok && type !== '' && !type.startsWith('text/html');
  if (!found) {
    await asset.body?.cancel();
    return notFound(REGISTRY_INDEX);
  }
  const headers = new Headers(asset.headers);
  headers.set('access-control-allow-origin', '*');
  headers.set('content-type', typeOf(pathname));
  for (const [name, value] of Object.entries(SECURITY)) headers.set(name, value);
  return respond(request, asset.body, headers, httpDate(asset.headers.get('last-modified')));
}

// RFC 9110 §13.2.2, in order: If-Match, else If-Unmodified-Since, fails with 412; then If-None-Match, else
// If-Modified-Since, answers 304. Dates compare in whole seconds, as HTTP dates carry them.
async function respond(
  request: Request,
  body: ReadableStream | ArrayBuffer | null,
  headers: Headers,
  modified: number | null,
  status = 200,
): Promise<Response> {
  const h = request.headers;
  const etag = headers.get('etag');
  const ifMatch = h.get('if-match');
  const unmodifiedSince = httpDate(h.get('if-unmodified-since'));
  const ifNoneMatch = h.get('if-none-match');
  const modifiedSince = httpDate(h.get('if-modified-since'));
  const failed =
    ifMatch !== null
      ? !matches(ifMatch, etag, true)
      : unmodifiedSince !== null && modified !== null && modified > unmodifiedSince;
  const notModified =
    ifNoneMatch !== null
      ? matches(ifNoneMatch, etag, false)
      : modifiedSince !== null && modified !== null && modified <= modifiedSince;
  if (!failed && !notModified) return new Response(body, { status, headers });
  if (body instanceof ReadableStream) await body.cancel();
  headers.delete('content-range');
  headers.delete('content-length');
  return failed ? plain(412, 'Precondition failed') : new Response(null, { status: 304, headers });
}

// Strong comparison (If-Match) never matches a weak tag; weak comparison (If-None-Match) ignores W/.
const matches = (header: string, etag: string | null, strong: boolean): boolean => {
  if (header.trim() === '*') return true;
  if (etag === null) return false;
  const weak = (tag: string) => tag.replace(/^W\//, '');
  return header
    .split(',')
    .map((tag) => tag.trim())
    .some((tag) => (strong ? tag === etag && !tag.startsWith('W/') : weak(tag) === weak(etag)));
};

const httpDate = (value: string | null): number | null => {
  const time = value === null ? NaN : Date.parse(value);
  return Number.isNaN(time) ? null : Math.floor(time / 1000);
};

// Own keys only, so a name ending .constructor or .__proto__ reads no prototype property.
const typeOf = (key: string): string => {
  const extension = key.slice(key.lastIndexOf('.') + 1).toLowerCase();
  return Object.hasOwn(contentTypes, extension) ? (contentTypes as Record<string, string>)[extension] : 'application/octet-stream';
};

// The registry is public and sends no credentials, so any origin may read it with any request headers.
const preflight = (): Response =>
  new Response(null, {
    status: 204,
    headers: {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, HEAD, OPTIONS',
      'access-control-allow-headers': '*',
      'access-control-max-age': '86400',
    },
  });

// no-store: a release that isn't published yet must not stay missing in a cache once it is.
const notFound = (next?: string): Response => plain(404, next ? `Not found. ${next}` : 'Not found');

// An error carries the CORS header too, so a page fetching the registry can read why its request failed.
const plain = (status: number, body: string, extra: Record<string, string> = {}): Response =>
  new Response(`${body}\n`, {
    status,
    headers: {
      'access-control-allow-origin': '*',
      'cache-control': 'no-store',
      'content-type': 'text/plain; charset=utf-8',
      ...SECURITY,
      ...extra,
    },
  });
