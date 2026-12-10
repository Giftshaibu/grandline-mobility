export const siteOrigin = "https://mobility.grandlineautomw.com";
export function privatePage(path: string) {
 return /^\/(?:account|staff(?:-rides)?|my-businesses|my-rides|ride|saved|compare)(?:\/|$)/.test(path);
}
export function canonicalLinks(path: string) {
 if (privatePage(path)) return [];
 return [{ rel: 'canonical', href: siteOrigin + (path.replace(/\/$/, '') || '/') }];
}
