type Row = Record<string, unknown>;
export type SitemapSource = {
  endpoint: string;
  rows: string;
  vehicleCursor?: boolean;
  singlePage?: boolean;
  paths: (row: Row) => string[];
};
export type SitemapConfig = {
  origin: string;
  pages: string[];
  sources: SitemapSource[];
};

const xml = (value: string) => value.replace(/[<>&"']/g, (character) =>
  ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[character]!);
const document = (tag: string, body: string) =>
  `<?xml version="1.0" encoding="UTF-8"?><${tag} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</${tag}>`;
const chunkSize = 10000;

/** Only public catalogue APIs are used. A failed page must never become a partial sitemap. */
async function collect(source: SitemapSource, api: string, transport: typeof fetch) {
  const paths: string[] = [];
  const seen = new Set<string>();
  let cursor: string | null = null;
  do {
    const url = new URL(api.replace(/\/$/, '') + '/api/v1' + source.endpoint);
    url.searchParams.set('limit', '50');
    if (cursor) url.searchParams.set('cursor', cursor);
    const response = await transport(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Public catalogue unavailable');
    const page = await response.json() as Row;
    const rows = page[source.rows];
    if (!Array.isArray(rows)) throw new Error('Invalid catalogue response');
    for (const row of rows) {
      if (!row || typeof row !== 'object' || typeof row['slug'] !== 'string' || !row['slug'])
        throw new Error('Invalid catalogue record');
      paths.push(...source.paths(row as Row));
    }
    const info = source.vehicleCursor ? page['pageInfo'] as Row | undefined : page;
    const next = source.singlePage ? null : info?.['nextCursor'];
    if (next !== null && typeof next !== 'string') throw new Error('Invalid catalogue cursor');
    cursor = next as string | null;
    if (cursor) {
      if (seen.has(cursor)) throw new Error('Repeated catalogue cursor');
      seen.add(cursor);
    }
  } while (cursor);
  return paths;
}

export function createSitemapHandler(config: SitemapConfig, api: string, transport: typeof fetch = fetch) {
  let cache: { paths: string[]; expires: number } | undefined;
  let pending: Promise<string[]> | undefined;
  const catalogue = async () => {
    if (cache && cache.expires > Date.now()) return cache.paths;
    pending ??= Promise.all(config.sources.map((source) => collect(source, api, transport)))
      .then((groups) => {
        const paths = [...new Set(groups.flat())].sort();
        cache = { paths, expires: Date.now() + 60000 };
        return paths;
      }).finally(() => { pending = undefined; });
    return pending;
  };
  const urlset = (paths: string[]) => document('urlset', [...new Set(paths)].map((path) =>
    `<url><loc>${xml(config.origin + path)}</loc></url>`).join(''));
  return async (request: Request): Promise<Response | undefined> => {
    const path = new URL(request.url).pathname;
    if (path === '/robots.txt') return new Response(
      `User-agent: *\nAllow: /\n\nSitemap: ${config.origin}/sitemap.xml\n`,
      { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=300' } });
    if (path !== '/sitemap.xml' && !path.startsWith('/sitemaps/')) return undefined;
    if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    try {
      let body: string;
      if (path === '/sitemaps/pages.xml') body = urlset(config.pages);
      else if (path === '/sitemap.xml') {
        const paths = await catalogue();
        const files = ['/sitemaps/pages.xml', ...Array.from({ length: Math.ceil(paths.length / chunkSize) },
          (_, index) => `/sitemaps/listings-${index + 1}.xml`)];
        body = document('sitemapindex', files.map((file) => `<sitemap><loc>${xml(config.origin + file)}</loc></sitemap>`).join(''));
      } else {
        const match = /^\/sitemaps\/listings-([1-9]\d*)\.xml$/.exec(path);
        if (!match) return new Response('Not found', { status: 404 });
        const paths = await catalogue();
        const offset = (Number(match[1]) - 1) * chunkSize;
        if (offset >= paths.length) return new Response('Not found', { status: 404 });
        body = urlset(paths.slice(offset, offset + chunkSize));
      }
      return new Response(request.method === 'HEAD' ? null : body, {
        headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=60' },
      });
    } catch {
      return new Response('Sitemap temporarily unavailable. Please retry.', {
        status: 503, headers: { 'retry-after': '60', 'cache-control': 'no-store' },
      });
    }
  };
}
