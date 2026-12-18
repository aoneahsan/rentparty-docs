/**
 * The build-output SEO contract (SA-P24, P26, P29, P30, P31): the build fails instead of a search console
 * finding it a month later. `yarn build` runs it last (`yarn seo:contract`, `.mts` so Node runs it as a module with no package.json in plugins/), on the files GitHub Pages will
 * serve: a separate step, because Docusaurus runs plugins' `postBuild` hooks concurrently and the redirect pages
 * would not exist yet inside one.
 *
 * - `trailingSlash: true`: every page is `<route>/index.html`, so GitHub Pages 301s `/x` to `/x/` and never
 *   404s the slashed form (SA-P26).
 * - Every page: one `<title>`, one description, one self-canonical in the slashed form, no `noindex` except
 *   the 404 page and `/search`; every JSON-LD block parses (SA-P24, P29, P30).
 * - The 404 page, which GitHub Pages serves for every unknown address: one `noindex`, and no canonical, `og:url` or
 *   language alternate, which would point search engines at `/404.html/` (F-DISC-03).
 * - Every `sitemap.xml` URL is slashed and exists in the output.
 * - Every own link in `llms.txt` is slashed (or names a file) and exists in the output, so none answers 301 (F-DISC-07).
 * - Every page in a language's `sitemap.xml` is in that language's `llms.txt`: the English file is written by hand, the
 *   others by `plugins/llms-index.ts` (SA-RENTPARTY-013).
 * - Every post in `feed.xml`, and in the blog's own RSS and Atom feeds, carries a category (SA-RENTPARTY-014).
 * - Every page's title leaves at least one word in its language's search index, so the search field finds the page by
 *   its own words in every script (`plugins/search-words.ts`).
 * - Every redirect the site promises exists, and lands on a page that exists (SA-P31).
 * - No Markdown bold reaches a reader as literal `**`, in the text or the description (ISSUE-037).
 * - Every indexable page's description is 25 to 160 characters, the band outside which Bing Webmaster Tools
 *   reports "Meta Description too long or too short" and cuts the snippet (ISSUE-088).
 * - A docs page whose own section headings are mostly questions carries one FAQPage asking exactly those questions,
 *   in order, each with an answer; no other page carries one, nor does a More from Zaions page, which advertises
 *   another product. A question and answer marked on one page of a language is marked on no other: Google's FAQ
 *   guidelines bar FAQPage for advertising and ask that repeated FAQ content be marked once (D-288,
 *   `plugins/faq-page.ts`).
 * - A docs page's `last_update.date` is never older than the last change to its words: a commit after that day, or
 *   words changed and not yet committed while the date isn't today (the page and its sitemap `lastmod` print that
 *   day). Front matter alone is not the words (ISSUE-108).
 */
import {execFileSync} from 'node:child_process';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {type Redirect, seoRedirects} from './seo-redirects.mts';

const PAGE_EXCEPTIONS = new Set(['404.html', 'search/index.html']);

/** The band a search description must fall in, in characters (ISSUE-088). */
export const DESCRIPTION_BAND = {min: 25, max: 160} as const;

const ENTITIES: Readonly<Record<string, string>> = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0'};

function htmlFiles(dir: string, base = dir): string[] {
  return readdirSync(dir, {withFileTypes: true}).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(full, base);
    return entry.name.endsWith('.html') ? [path.relative(base, full)] : [];
  });
}

const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;
const isRedirectPage = (html: string): boolean => /http-equiv=["']?refresh/i.test(html);

/**
 * Checks the not-found page against its own rule (F-DISC-03).
 *
 * @param html - the built `404.html`
 * @returns the problems found, empty when it carries one `noindex` and no canonical, `og:url` or alternate
 */
export function notFoundProblems(html: string): string[] {
  const problems: string[] = [];
  const noindex = count(html, /<meta[^>]+name=["']?robots["']?[^>]+noindex/gi);
  if (noindex !== 1) problems.push(`${noindex} robots noindex tags, not 1`);
  for (const [name, pattern] of [
    ['canonical', /<link[^>]+rel=["']?canonical["']?/gi],
    ['og:url', /<meta[^>]+property=["']?og:url["']?/gi],
    ['language alternate', /<link[^>]+hreflang=/gi],
  ] as const) {
    const found = count(html, pattern);
    if (found > 0) problems.push(`${found} ${name} tag(s)`);
  }
  return problems.map((problem) => `404.html: ${problem}`);
}

/**
 * Reads a built page's search description as a reader gets it. The minifier drops the quotes around a description
 * with no space in it, as most Japanese and Chinese ones are, so all three attribute forms are read, and character
 * references are decoded.
 *
 * @param html - a built page
 * @returns the description, or null when the page has none
 */
export function descriptionOf(html: string): string | null {
  const meta = /<meta[^>]+name=["']?description["']?[^>]*\scontent=(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(html);
  const raw = meta?.slice(1).find((value) => value !== undefined);
  return raw === undefined ? null : decodeReferences(raw);
}

/**
 * Decodes the character references a minifier leaves in text or an attribute: numeric ones and the few named ones.
 *
 * @param text - text as it stands in the HTML
 * @returns the text a reader gets
 */
function decodeReferences(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (reference, name: string) => {
    if (name.startsWith('#')) {
      const code = /^#x/i.test(name) ? Number.parseInt(name.slice(2), 16) : Number.parseInt(name.slice(1), 10);
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : reference;
    }
    return ENTITIES[name.toLowerCase()] ?? reference;
  });
}

/**
 * Measures a built page's description against the band, in characters, never UTF-16 units (ISSUE-088).
 *
 * @param html - a built page
 * @returns the problem, or null when the description fits (a missing one is the description count's problem)
 */
export function descriptionBandProblem(html: string): string | null {
  const description = descriptionOf(html);
  if (description === null) return null;
  const length = [...description].length;
  if (length >= DESCRIPTION_BAND.min && length <= DESCRIPTION_BAND.max) return null;
  return `its description is ${length} characters, outside ${DESCRIPTION_BAND.min} to ${DESCRIPTION_BAND.max}: "${description}"`;
}

/**
 * Finds Markdown bold that reached the reader as literal asterisks (ISSUE-037). CommonMark closes `**` after
 * punctuation only when a space or more punctuation follows it, and opens one before punctuation only after a space or
 * punctuation. Japanese and Chinese put no space around `。`, `：` or a code span, so `**全員が別の街にいる。**ログイン`
 * prints its asterisks. Scripts, styles and code are left out: an asterisk there is meant.
 *
 * @param html - a built page
 * @returns a short excerpt around each leaked run, empty when the text and the description carry none
 */
export function leakedBold(html: string): string[] {
  const description = descriptionOf(html) ?? '';
  const text = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|pre|code|kbd|textarea)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, '');
  return [...`${description}\n${text}`.matchAll(/.{0,12}\*\*.{0,12}/g)].map(([excerpt]) => excerpt.replace(/\s+/g, ' ').trim());
}

/** A heading that asks: a Latin, full-width or Arabic question mark at its end, as `plugins/faq-page.ts` reads one. */
const QUESTION_END = /[?？؟]$/u;

/** One line as a reader gets it: runs of spaces and line breaks closed up, a French narrow space kept. */
const oneLine = (text: string): string => text.replace(/[ \t\r\n]+/g, ' ').trim();

/** A heading's text as a reader gets it: tags out, references decoded, the hash link's zero-width space gone. */
const headingText = (html: string): string => oneLine(decodeReferences(html.replace(/<[^>]+>/g, '')).replace(/\u200b/g, ''));

/** One schema.org FAQPage as this contract reads it. */
interface FaqPageData {
  mainEntity?: unknown;
}

/**
 * The FAQPage nodes among a page's JSON-LD blocks, at the top level or in a `@graph`. A block that does not parse is
 * the page check's own problem, so it is skipped here.
 *
 * @param html - a built page
 * @returns every FAQPage node found
 */
function faqPages(html: string): FaqPageData[] {
  const found: FaqPageData[] = [];
  for (const [, json = ''] of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    let data: unknown;
    try {
      data = JSON.parse(json);
    } catch {
      continue;
    }
    const top = Array.isArray(data) ? data : [data];
    const graph = top.flatMap((node) => {
      const inner = (node as {'@graph'?: unknown} | null)?.['@graph'];
      return Array.isArray(inner) ? inner : [];
    });
    for (const node of [...top, ...graph]) {
      if (node !== null && typeof node === 'object' && (node as {'@type'?: unknown})['@type'] === 'FAQPage') found.push(node as FaqPageData);
    }
  }
  return found;
}

/**
 * Holds a docs page's FAQPage data to its own question headings (D-288). Only the article's headings count, the ones
 * Docusaurus gives an anchor: the More from Zaions band's heading below the article is not the page's. A page whose
 * headings are mostly questions carries exactly one FAQPage asking exactly those questions in order, each answered;
 * any other page carries none, and so does every page under `ecosystem/`, whose questions are about another product.
 *
 * @param html - a built page
 * @returns the problems found, empty when the data matches the page or the page is not a doc
 */
export function faqProblems(html: string): string[] {
  if (!/<html[^>]*\bdocs-doc-page\b/.test(html)) return [];
  const start = html.indexOf('theme-doc-markdown');
  if (start === -1) return [];
  const end = html.indexOf('theme-doc-footer', start);
  const article = html.slice(start, end === -1 ? undefined : end);
  const headings = [...article.matchAll(/<h2\b[^>]*\bclass=["']?anchor\b[^>]*>([\s\S]*?)<\/h2>/g)].map(([, inner = '']) => headingText(inner));
  const questions = headings.filter((heading) => QUESTION_END.test(heading));
  const faqs = faqPages(html);
  if (/<html[^>]*\bdocs-doc-id-ecosystem\//.test(html)) {
    return faqs.length === 0 ? [] : ['a FAQPage on a More from Zaions page, which advertises another product'];
  }
  if (questions.length === 0 || questions.length * 2 <= headings.length) {
    return faqs.length === 0 ? [] : ['a FAQPage on a page whose headings are not mostly questions'];
  }
  if (faqs.length !== 1) return [`${faqs.length} FAQPage blocks on a Q&A page, not 1`];
  const entries = Array.isArray(faqs[0]?.mainEntity) ? (faqs[0].mainEntity as unknown[]) : [];
  const asked = entries.map((entry) => {
    const name = (entry as {name?: unknown} | null)?.name;
    return typeof name === 'string' ? oneLine(name) : '';
  });
  const problems: string[] = [];
  const differs = Math.max(asked.length, questions.length);
  const at = Array.from({length: differs}, (_, index) => index).find((index) => asked[index] !== questions[index]);
  if (at !== undefined) {
    problems.push(`its FAQPage asks ${asked.length} question(s) and the page ${questions.length}; first difference "${asked[at] ?? '(none)'}" against "${questions[at] ?? '(none)'}"`);
  }
  entries.forEach((entry, index) => {
    const text = (entry as {acceptedAnswer?: {text?: unknown}} | null)?.acceptedAnswer?.text;
    if (typeof text !== 'string' || text.trim() === '') problems.push(`its FAQPage answer to "${asked[index] ?? ''}" is empty`);
  });
  return problems;
}

/**
 * Every question and answer a built page's FAQPage data marks, each as one string, so a locale can be checked for a
 * question and answer marked on two pages.
 *
 * @param html - a built page
 * @returns the question, a line break and the answer, once per marked question
 */
export function faqItems(html: string): string[] {
  return faqPages(html).flatMap((faq) =>
    (Array.isArray(faq.mainEntity) ? faq.mainEntity : []).map((entry: unknown) => {
      const {name, acceptedAnswer} = (entry ?? {}) as {name?: unknown; acceptedAnswer?: {text?: unknown}};
      return `${oneLine(String(name ?? ''))}\n${String(acceptedAnswer?.text ?? '')}`;
    }),
  );
}

/**
 * The pages a language's sitemap lists and its `llms.txt` leaves out (SA-RENTPARTY-013).
 *
 * @param params.sitemap - the sitemap's XML
 * @param params.llms - the text of `llms.txt`
 * @param params.skip - top-level folders that belong to other locales, which the root sitemap lists too
 * @returns the addresses left out, in the sitemap's order
 */
export function pagesLlmsLacks({sitemap, llms, skip}: {sitemap: string; llms: string; skip: ReadonlySet<string>}): string[] {
  const linked = new Set([...llms.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map(([, href = '']) => href));
  return [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(([, loc = '']) => loc)
    .filter((loc) => !skip.has(new URL(loc).pathname.split('/')[1] ?? '') && !linked.has(loc));
}

/**
 * The posts of a feed that carry no category (SA-RENTPARTY-014). RSS holds a post in an `<item>` and writes the category
 * as text; Atom holds it in an `<entry>` and writes the category in `term`.
 *
 * @param feed - the feed's XML, RSS or Atom
 * @returns each such post's address
 */
export function postsWithoutCategory(feed: string): string[] {
  return [...feed.matchAll(/<(item|entry)>([\s\S]*?)<\/\1>/g)]
    .filter(([, , post = '']) => !/<category>\s*[^\s<]|<category\b[^>]*\bterm="\s*[^\s"]/.test(post))
    .map(([, , post = '']) => {
      const [, rssLink, atomLink] = /<link>([^<]+)<\/link>|<link href="([^"]+)"/.exec(post) ?? [];
      return rssLink ?? atomLink ?? 'a post with no link';
    });
}

/** The titles' part of `search-index.json`: each title's words by their number, then the words themselves. */
interface TitleIndex {
  documents: {i: number; t: string}[];
  index: {fieldVectors: [string, number[]][]; invertedIndex: [string, {_index: number}][]};
}

/**
 * The pages a language's search can't find by any word of their title. A word trimmed to nothing is still in the index,
 * as an empty one that no search can ask for, so it doesn't count.
 *
 * @param searchIndex - the text of `search-index.json`, whose first part is the titles
 * @returns those titles
 */
export function titlesSearchMisses(searchIndex: string): string[] {
  const [titles] = JSON.parse(searchIndex) as TitleIndex[];
  if (titles === undefined) return ['every page: the index is empty'];
  const {fieldVectors, invertedIndex} = titles.index;
  const empty = invertedIndex.find(([word]) => word === '')?.[1]._index;
  // A title's vector is its words' numbers, each followed by its weight.
  const found = new Set(
    fieldVectors.filter(([, vector]) => vector.some((value, at) => at % 2 === 0 && value !== empty)).map(([field]) => field),
  );
  return titles.documents.filter(({i}) => !found.has(`t/${i}`)).map(({t}) => t);
}

/**
 * Checks one built page against the contract.
 *
 * @param html - the page's HTML
 * @param file - its path relative to the locale's output folder
 * @param siteUrl - the site origin; a canonical on another origin (a page sharing a sister site's words) keeps
 *   that site's URL form, so only same-origin canonicals must be slashed
 * @returns the problems found, empty when the page passes
 */
export function pageProblems(html: string, file: string, siteUrl: string): string[] {
  if (file === '404.html') return notFoundProblems(html);
  if (PAGE_EXCEPTIONS.has(file) || isRedirectPage(html)) return [];
  const problems: string[] = [];
  const titles = count(html, /<title[\s>]/g);
  const descriptions = count(html, /<meta[^>]+name=["']?description["']?[\s>/]/g);
  const canonicals = [...html.matchAll(/<link[^>]+rel=["']?canonical["']?[^>]*>/g)];
  if (titles !== 1) problems.push(`${titles} <title> tags`);
  if (descriptions !== 1) problems.push(`${descriptions} meta descriptions`);
  if (canonicals.length !== 1) problems.push(`${canonicals.length} canonicals`);
  const href = /href=["']?([^"'\s>]+)/.exec(canonicals[0]?.[0] ?? '')?.[1] ?? '';
  if (canonicals.length === 1 && href.startsWith(siteUrl) && !href.endsWith('/')) problems.push(`canonical ${href} is not in the slashed form`);
  if (/<meta[^>]+name=["']?robots["']?[^>]+noindex/i.test(html)) problems.push('noindex on a public page');
  for (const [, json] of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(json ?? '');
    } catch {
      problems.push('a JSON-LD block does not parse');
    }
  }
  const band = descriptionBandProblem(html);
  if (band !== null) problems.push(band);
  const leaks = leakedBold(html);
  if (leaks.length > 0) problems.push(`${leaks.length} literal ** run(s), the first "${leaks[0]}"`);
  problems.push(...faqProblems(html));
  return problems.map((problem) => `${file}: ${problem}`);
}

/**
 * Turns a route into the file GitHub Pages serves for it under `trailingSlash: true`.
 *
 * @param outDir - the locale's output folder
 * @param route - a route such as `/domains/health` or `/`
 * @returns the absolute path of `<route>/index.html`
 */
const servedFile = (outDir: string, route: string): string => path.join(outDir, route.replace(/^\/|\/$/g, ''), 'index.html');

/** A page's words: the file without its front matter. */
const bodyOf = (text: string): string => text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');

/** The day a page says its words last changed, from `last_update.date` in its front matter. */
const datedDay = (text: string): string | null =>
  /^---\r?\n[\s\S]*?^last_update:\s*\r?\n\s+date:\s*(\d{4}-\d{2}-\d{2})/m.exec(text)?.[1] ?? null;

/**
 * Pages whose words changed after the day their `last_update.date` names (ISSUE-108). History is read once, and a body
 * is compared only where a newer commit or an uncommitted change touched the file.
 *
 * @param siteDir - the site root (a git working tree)
 * @param today - the local day, `YYYY-MM-DD`
 * @returns the problems found
 */
export function staleDates(siteDir: string, today: string): string[] {
  const git = (...args: string[]): string => execFileSync('git', args, {cwd: siteDir, encoding: 'utf8', maxBuffer: 64 << 20});
  const pages = git('ls-files', '--', 'docs/**/*.md', 'docs/**/*.mdx', 'i18n/**/*.md', 'i18n/**/*.mdx').split('\n').filter(Boolean);
  const dated = new Map<string, string>();
  for (const file of pages) {
    const day = datedDay(readFileSync(path.join(siteDir, file), 'utf8'));
    if (day !== null) dated.set(file, day);
  }
  if (dated.size === 0) return [];
  const oldest = [...dated.values()].sort()[0];
  const problems: string[] = [];
  // every commit since the oldest dated day, newest first, with the files it touched
  const log = git('log', `--since=${oldest}T00:00:00`, '--format=@%H %cs', '--name-only', '--', 'docs', 'i18n');
  const seen = new Set<string>();
  let commit = '';
  let day = '';
  for (const line of log.split('\n')) {
    if (line.startsWith('@')) {
      [commit, day] = line.slice(1).split(' ');
      continue;
    }
    const file = line.trim();
    const says = dated.get(file);
    if (says === undefined || seen.has(file) || day <= says) continue;
    // a page the commit created carries the day it was written; only an edit can leave the date behind its words
    let before: string;
    try {
      before = execFileSync('git', ['show', `${commit}^:${file}`], {cwd: siteDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).replace(/\r\n/g, '\n');
    } catch {
      continue;
    }
    const after = git('show', `${commit}:${file}`).replace(/\r\n/g, '\n');
    if (bodyOf(before) === bodyOf(after)) continue;
    seen.add(file);
    problems.push(`${file}: its words changed on ${day} (${commit.slice(0, 8)}), but last_update says ${says}`);
  }
  for (const file of git('diff', '--name-only', 'HEAD', '--', 'docs', 'i18n').split('\n').filter(Boolean)) {
    const says = dated.get(file);
    if (says === undefined || says >= today || seen.has(file)) continue;
    const now = readFileSync(path.join(siteDir, file), 'utf8').replace(/\r\n/g, '\n');
    const head = git('show', `HEAD:${file}`).replace(/\r\n/g, '\n');
    if (bodyOf(now) !== bodyOf(head)) problems.push(`${file}: its words changed and are not committed yet, but last_update says ${says}`);
  }
  return problems;
}

/**
 * Checks one locale's output folder.
 *
 * @param params.outDir - the locale's output folder (`build` for English, `build/<locale>` otherwise)
 * @param params.prefix - the locale's path prefix (`''` or `/fr`)
 * @param params.siteUrl - the site origin
 * @param params.redirects - every redirect the site must serve
 * @param params.skip - top-level folders that belong to other locales
 * @returns the problems found
 */
export function checkLocale({outDir, prefix, siteUrl, redirects, skip}: {
  outDir: string; prefix: string; siteUrl: string; redirects: readonly Redirect[]; skip: ReadonlySet<string>;
}): string[] {
  const problems: string[] = [];
  const files = readdirSync(outDir, {withFileTypes: true}).flatMap((entry) => {
    if (entry.isDirectory()) return skip.has(entry.name) ? [] : htmlFiles(path.join(outDir, entry.name), outDir);
    return entry.name.endsWith('.html') ? [entry.name] : [];
  });
  const marked = new Map<string, string[]>();
  for (const file of files) {
    const relative = file.split(path.sep).join('/');
    if (!relative.endsWith('index.html') && !PAGE_EXCEPTIONS.has(relative)) {
      problems.push(`${relative}: a page outside <route>/index.html is a 404 for its slashed address`);
    }
    const html = readFileSync(path.join(outDir, file), 'utf8');
    problems.push(...pageProblems(html, relative, siteUrl));
    for (const item of faqItems(html)) marked.set(item, [...(marked.get(item) ?? []), relative]);
  }
  for (const [item, pages] of marked) {
    if (pages.length > 1) problems.push(`${pages.join(' and ')}: both mark the FAQ question "${item.split('\n')[0]}" with the same answer; mark it once`);
  }
  for (const name of ['llms.txt', 'llms-full.txt', 'pricing.md']) {
    const file = path.join(outDir, name);
    if (!existsSync(file)) problems.push(`${name} is missing`);
    else if (!readFileSync(file, 'utf8').trimStart().startsWith('# ')) problems.push(`${name} is not Markdown`);
  }
  const full = path.join(outDir, 'llms-full.txt');
  if (existsSync(full) && !readFileSync(full, 'utf8').includes('\n## ')) {
    problems.push('llms-full.txt has no guide pages');
  }
  const llms = path.join(outDir, 'llms.txt');
  if (existsSync(llms)) {
    for (const [, href = ''] of readFileSync(llms, 'utf8').matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
      if (!href.startsWith(siteUrl)) continue;
      const route = new URL(href).pathname;
      const own = route === prefix || route.startsWith(`${prefix}/`) ? route.slice(prefix.length) : null;
      if (own === null) continue;
      if (/\.[a-z]+$/.test(own)) {
        if (!existsSync(path.join(outDir, own))) problems.push(`llms.txt: ${href} names a file the output lacks`);
      } else if (!own.endsWith('/')) problems.push(`llms.txt: ${href} is not in the slashed form, so it answers 301`);
      else if (!existsSync(servedFile(outDir, own))) problems.push(`llms.txt: ${href} has no page in the output`);
    }
  }
  for (const name of ['feed.xml', 'blog/rss.xml', 'blog/atom.xml']) {
    const file = path.join(outDir, name);
    if (!existsSync(file)) continue;
    for (const post of postsWithoutCategory(readFileSync(file, 'utf8'))) {
      problems.push(`${name}: ${post} has no <category>; name its topics in blog/topics.yml`);
    }
  }
  const search = path.join(outDir, 'search-index.json');
  if (!existsSync(search)) problems.push('search-index.json is missing');
  else {
    const missed = titlesSearchMisses(readFileSync(search, 'utf8'));
    if (missed.length > 0) {
      problems.push(`search-index.json: ${missed.length} title(s) have no word in the index, the first "${missed[0]}"; see plugins/search-words.ts`);
    }
  }
  const sitemap = path.join(outDir, 'sitemap.xml');
  if (existsSync(sitemap) && existsSync(llms)) {
    const fix = prefix === '' ? 'add it to static/llms.txt with its own title and description' : 'plugins/llms-index.ts writes this file';
    for (const loc of pagesLlmsLacks({sitemap: readFileSync(sitemap, 'utf8'), llms: readFileSync(llms, 'utf8'), skip})) {
      problems.push(`llms.txt: ${loc} is in the sitemap and not in this file; ${fix}`);
    }
  }
  if (existsSync(sitemap)) {
    for (const [, loc = ''] of readFileSync(sitemap, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) {
      if (!loc.startsWith(siteUrl)) continue;
      if (!loc.endsWith('/') && !/\.[a-z]+$/.test(loc)) problems.push(`sitemap: ${loc} is not in the slashed form`);
      const route = loc.slice(siteUrl.length);
      const own = route === prefix || route.startsWith(`${prefix}/`) ? route.slice(prefix.length) : null;
      if (own !== null && !/\.[a-z]+$/.test(own) && !existsSync(servedFile(outDir, own))) problems.push(`sitemap: ${loc} has no page in the output`);
    }
  }
  for (const {to, from} of redirects) {
    if (!existsSync(servedFile(outDir, to))) problems.push(`redirect target ${to} has no page`);
    for (const source of from) {
      const file = servedFile(outDir, source);
      if (!existsSync(file) || !isRedirectPage(readFileSync(file, 'utf8'))) problems.push(`redirect ${source} → ${to} was not written`);
    }
  }
  return problems.map((problem) => `${prefix || '/'} ${problem}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // The site root is the nearest folder above this file holding docusaurus.config.ts (plugins/ or src/plugins/).
  let siteDir = path.dirname(fileURLToPath(import.meta.url));
  while (!existsSync(path.join(siteDir, 'docusaurus.config.ts')) && path.dirname(siteDir) !== siteDir) siteDir = path.dirname(siteDir);
  const config = readFileSync(path.join(siteDir, 'docusaurus.config.ts'), 'utf8');
  const siteUrl = /const SITE_URL\s*=[^\n]*?'(https?:\/\/[^']+)'/.exec(config)?.[1] ?? '';
  const problems: string[] = [];
  if (!/^\s*trailingSlash: true,/m.test(config)) problems.push('trailingSlash must be true: GitHub Pages 404s the slashed form otherwise');
  const buildDir = path.join(siteDir, 'build');
  const i18nDir = path.join(siteDir, 'i18n');
  const locales = existsSync(i18nDir) ? readdirSync(i18nDir).filter((locale) => locale !== 'en') : [];
  const builtLocales = locales.filter((locale) => existsSync(path.join(buildDir, locale, 'index.html')));
  const redirects = seoRedirects(siteDir);
  const skip = new Set(locales);
  problems.push(...checkLocale({outDir: buildDir, prefix: '', siteUrl, redirects, skip}));
  for (const locale of builtLocales) {
    problems.push(...checkLocale({outDir: path.join(buildDir, locale), prefix: `/${locale}`, siteUrl, redirects, skip: new Set()}));
  }
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  problems.push(...staleDates(siteDir, today));
  if (problems.length > 0) {
    process.stderr.write(`seo-contract: ${problems.length} problem(s)\n${problems.slice(0, 60).join('\n')}\n`);
    process.exit(1);
  }
  process.stdout.write(`seo-contract: ${1 + builtLocales.length} locale(s) pass\n`);
}
