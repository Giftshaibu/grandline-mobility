import { createSitemapHandler } from './sitemap';
import { sitemapConfig } from './seo-config';
import { privatePage } from './seo';
const sitemap = createSitemapHandler(sitemapConfig, import.meta.env['VITE_API_BASE_URL']?.trim() || 'https://api.grandlineautomw.com');
export async function seoResponse(request: Request) {
 return sitemap(request);
}
export function seoHeaders(request: Request, response: Response) {
 const url = new URL(request.url);
 if (privatePage(url.pathname) || response.status >= 400 || url.searchParams.has('application')) {
  const headers = new Headers(response.headers);
  headers.set('X-Robots-Tag', 'noindex, follow');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
 }
 return response;
}
