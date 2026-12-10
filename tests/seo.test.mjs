import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSitemapHandler } from '../src/lib/sitemap.ts';
import { sitemapConfig } from '../src/lib/seo-config.ts';
import { canonicalLinks, privatePage, siteOrigin } from '../src/lib/seo.ts';

const request = path => new Request('https://example.com' + path);
const config = {
  origin: 'https://example.com', pages: ['/', '/contact'],
  sources: [{ endpoint: '/things', rows: 'items', paths: row => ['/things/' + encodeURIComponent(row.slug)] }],
};
test('all cursor pages are included, escaped and deduplicated; index links use the canonical host', async () => {
  const calls = [];
  const handler = createSitemapHandler(config, 'https://api.example.com', async url => {
    calls.push(url.href);
    return Response.json(url.searchParams.has('cursor')
      ? { items: [{ slug: 'second' }, { slug: 'first' }], nextCursor: null }
      : { items: [{ slug: 'first' }, { slug: 'a&b' }], nextCursor: 'next&cursor' });
  });
  const index = await handler(request('/sitemap.xml'));
  assert.equal(index.status, 200);
  assert.match(await index.text(), /https:\/\/example.com\/sitemaps\/listings-1.xml/);
  const response = await handler(request('/sitemaps/listings-1.xml'));
  const body = await response.text();
  assert.match(body, /things\/second/);
  assert.match(body, /things\/a%26b/);
  assert.equal((body.match(/things\/first/g) || []).length, 1);
  assert.equal(calls.length, 2);
  assert.equal(new URL(calls[1]).searchParams.get('cursor'), 'next&cursor');
  assert.match(response.headers.get('content-type'), /application\/xml/);
  assert.equal((await handler(request('/sitemaps/listings-2.xml'))).status, 404);
});
test('API failure and repeated cursor return 503 rather than a successful incomplete sitemap', async () => {
  for (const transport of [async () => new Response('', { status: 500 }),
    async () => Response.json({ items: [{ slug: 'one' }], nextCursor: 'loop' })]) {
    const handler = createSitemapHandler(config, 'https://api.example.com', transport);
    const response = await handler(request('/sitemap.xml'));
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
});
test('large catalogues split below protocol limits and HEAD has no body', async () => {
  const handler = createSitemapHandler(config, 'https://api.example.com', async () => Response.json({
    items: Array.from({ length: 10001 }, (_, index) => ({ slug: String(index) })), nextCursor: null,
  }));
  assert.match(await (await handler(request('/sitemap.xml'))).text(), /listings-2.xml/);
  const head = await handler(new Request('https://example.com/sitemap.xml', { method: 'HEAD' }));
  assert.equal(await head.text(), '');
});
test('robots advertises the product sitemap; static sitemap has no private or old-host URLs', async () => {
  const handler = createSitemapHandler(sitemapConfig, 'https://api.example.com');
  assert.match(await (await handler(request('/robots.txt'))).text(), new RegExp(siteOrigin + '/sitemap.xml'));
  const body = await (await handler(request('/sitemaps/pages.xml'))).text();
  assert.doesNotMatch(body, /grandlineauto\.net|\/staff|\/account|\/my-businesses|\/my-rides/);
  assert.ok(sitemapConfig.pages.every(path => !privatePage(path)));
  assert.equal(canonicalLinks('/contact/')[0].href, siteOrigin + '/contact');
  assert.deepEqual(canonicalLinks('/staff'), []);
  assert.ok(privatePage('/staff/submissions'));
  assert.ok(privatePage('/my-businesses'));
  assert.equal(await handler(request('/ordinary-page')), undefined);
});
