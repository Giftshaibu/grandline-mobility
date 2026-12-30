import type { SitemapConfig } from './sitemap';
export const sitemapConfig: SitemapConfig = {
 origin: "https://mobility.grandlineautomw.com",
 pages: ["/","/hire","/heavy-duty","/commercial","/logistics","/bike-operator","/kabaza","/taxi-operator","/list","/contact"],
 sources: ['hire','heavy-duty','commercial','logistics','bike-operator','kabaza','taxi-operator'].map(kind => ({ endpoint: '/mobility/catalogue/' + kind, rows: 'items', paths: row => ['/' + kind + '/' + encodeURIComponent(String(row['slug'])), '/businesses/' + encodeURIComponent(String(row['businessSlug']))] })),
};
