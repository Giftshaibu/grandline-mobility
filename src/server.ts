import handler from '@tanstack/react-start/server-entry';
import { seoResponse, seoHeaders } from './lib/seo-server';
export default {
 async fetch(request: Request) {
  const special = await seoResponse(request);
  if (special) return special;
  return seoHeaders(request, await handler.fetch(request));
 },
};
