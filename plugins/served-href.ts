/**
 * A page's address in the form the site serves without a redirect: under `trailingSlash: true` a route ends in `/`,
 * so `/ar/learn-the-game` answers 301 (F-DISC-07). An address naming a file (`/llms-full.txt`) keeps its name.
 *
 * @param permalink - a page's permalink, as the content plugins give it
 * @param siteUrl - the site's origin
 * @returns the absolute address, slashed
 */
export function servedHref(permalink: string, siteUrl: string): string {
  const url = new URL(permalink, siteUrl);
  if (!url.pathname.endsWith('/') && !/\.[a-z]+$/.test(url.pathname)) url.pathname += '/';
  return url.href;
}

/**
 * A pathname without its trailing slash (`/` stays `/`): under `trailingSlash: true` sitemap URLs end in `/`, and
 * lookups by route compare them in this one form.
 *
 * @param pathname - a pathname
 * @returns the same route, slashless
 */
export function routeKey(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
}
