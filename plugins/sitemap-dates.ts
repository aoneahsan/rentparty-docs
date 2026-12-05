/**
 * Sitemap languages and their dates: every page listed in every language with its alternates, and each language's
 * addresses dated by that language's own files.
 *
 * - `withLocaleAlternates` gives the default build's sitemap every page in all ten languages. That build cannot read a
 *   translated file's history, so it dates the translated addresses with the first locale release day.
 * - `copyLocaleDates` runs in each later locale build, which dates its own addresses from git, and copies those dates
 *   into the root sitemap, so `/sitemap.xml` and `/<locale>/sitemap.xml` never disagree about a page.
 * - `readWritten` waits for a file another plugin writes in the same `postBuild` round.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

/** How long `postBuild` waits for another plugin's file, and how often it looks. */
const WRITTEN_WAIT_MS = 30_000;
const WRITTEN_POLL_MS = 25;

export const SITE_LOCALES = ['en', 'zh-Hans', 'hi', 'es', 'ar', 'fr', 'pt-BR', 'ru', 'ja', 'ur'] as const;
export const LOCALE_RELEASE_DAY = '2026-11-28';
const LOCALE_FLAG = process.argv.indexOf('--locale');
const singleLocale = LOCALE_FLAG < 0 ? process.argv.find((arg) => arg.startsWith('--locale='))?.slice(9)
  : process.argv[LOCALE_FLAG + 1];

/**
 * Full builds prefix translated URLs. Docusaurus omits that prefix for a single `--locale` build, so its
 * immutable CLI argument supplies the locale in that case. Parallel builds never share a mutable locale value.
 */
export function localeOf(address: string): string {
  const first = new URL(address).pathname.split('/')[1];
  return SITE_LOCALES.find((locale) => locale !== 'en' && locale === first) ??
    SITE_LOCALES.find((locale) => locale === singleLocale) ?? 'en';
}

/** The same docs route in every language, from the active build's URL. */
function localeUrl(address: string, locale: string): string {
  const url = new URL(address);
  const current = localeOf(address);
  const currentPrefix = current === 'en' ? '' : `/${current}`;
  const route = currentPrefix && url.pathname.startsWith(`${currentPrefix}/`)
    ? url.pathname.slice(currentPrefix.length)
    : url.pathname;
  url.pathname = locale === 'en' ? route : `/${locale}${route}`;
  return url.href;
}

/** Native Docusaurus sitemap items enriched with reciprocal language links. */
export function withLocaleAlternates<Item extends { readonly url: string; readonly lastmod?: string | null }>(
  items: readonly Item[],
): (Item & { readonly links: readonly { readonly lang: string; readonly url: string }[] })[] {
  return items.flatMap((item) => {
    const links = SITE_LOCALES.map((locale) => ({ lang: locale, url: localeUrl(item.url, locale) }));
    const variants = [...links, { lang: 'x-default', url: localeUrl(item.url, 'en') }];
    if (localeOf(item.url) !== 'en') return [{ ...item, links: variants }];
    // Placeholder dates: each locale build replaces its own with its files' dates (`copyLocaleDates`).
    return SITE_LOCALES.map((locale) => ({
      ...item,
      url: localeUrl(item.url, locale),
      lastmod: locale === 'en' ? item.lastmod : LOCALE_RELEASE_DAY,
      links: variants,
    }));
  });
}

function isMissingFile(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT';
}

/**
 * Reads a file another plugin writes, once it is written in full. Docusaurus runs every plugin's `postBuild` at the
 * same time, so the other plugin may still be writing it. The build starts by clearing its output folder, so a
 * complete file (one that ends with `closing`) is this build's.
 *
 * @param file - absolute path of the file in the build output
 * @param closing - the closing tag a complete file ends with
 * @param keepOn - what the error says must stay switched on
 * @returns the file's text
 * @throws when the file is not complete within {@link WRITTEN_WAIT_MS}
 */
export async function readWritten(file: string, closing: string, keepOn: string): Promise<string> {
  const deadline = Date.now() + WRITTEN_WAIT_MS;
  for (;;) {
    const text = await readFile(file, 'utf8').catch((error: unknown) => {
      if (isMissingFile(error)) return '';
      throw error;
    });
    if (text.trimEnd().endsWith(closing)) return text;
    if (Date.now() >= deadline) {
      throw new Error(`site-pages: ${file} was not written within ${WRITTEN_WAIT_MS / 1000} s. ${keepOn} must stay on.`);
    }
    await delay(WRITTEN_POLL_MS);
  }
}

/**
 * Copies this language's sitemap dates into the root sitemap. Docusaurus builds the default locale first and then
 * each other locale in turn, never two at once, so the root sitemap is complete and only one build edits it at a time.
 * A single `--locale` build has no root sitemap of its own and leaves it alone.
 *
 * @param outDir - this locale's build folder (`build/<locale>`)
 * @param locale - the locale being built, never the default one
 * @throws when the root sitemap names an address of this language that its own sitemap does not list
 */
export async function copyLocaleDates(outDir: string, locale: string): Promise<void> {
  if (singleLocale !== undefined) return;
  const own = await readWritten(path.join(outDir, 'sitemap.xml'), '</urlset>', 'The sitemap plugin');
  const dates = new Map<string, string>();
  for (const [block] of own.matchAll(/<url>[\s\S]*?<\/url>/g)) {
    const loc = /<loc>([^<]+)<\/loc>/.exec(block)?.[1];
    const lastmod = /<lastmod>([^<]+)<\/lastmod>/.exec(block)?.[1];
    if (loc !== undefined && lastmod !== undefined) dates.set(loc, lastmod);
  }
  const rootFile = path.join(outDir, '..', 'sitemap.xml');
  const root = await readFile(rootFile, 'utf8');
  const unlisted: string[] = [];
  const dated = root.replace(/<url>[\s\S]*?<\/url>/g, (block) => {
    const loc = /<loc>([^<]+)<\/loc>/.exec(block)?.[1];
    if (loc === undefined || localeOf(loc) !== locale) return block;
    const lastmod = dates.get(loc);
    if (lastmod === undefined) {
      unlisted.push(loc);
      return block;
    }
    return block.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${lastmod}</lastmod>`);
  });
  if (unlisted.length > 0) {
    throw new Error(
      `site-pages: the root sitemap lists ${unlisted.length} ${locale} addresses that ${locale}/sitemap.xml does not, e.g. ${unlisted[0]}.`
    );
  }
  if (dated !== root) await writeFile(rootFile, dated, 'utf8');
}
