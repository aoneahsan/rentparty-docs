/**
 * Two page checks of the build-output SEO contract (`plugins/seo-contract.mts` runs them):
 *
 * - `staleDates`: a docs page's `last_update.date` is never older than the last change to its words (ISSUE-108).
 * - `homeProblems`: each language's docs home meets the docs-home standard (projects-finalization-record#2): a 500-word
 *   page; a Start here list of 3 to 5 steps and a Popular guides list of 8 to 12; one FAQPage of 4 to 6 questions; the
 *   day its words last changed; the More from Zaions band carrying 8 to 12 sibling products, each linked and followed;
 *   and a footer linking the product's home, its pricing and its download.
 */
import {execFileSync} from 'node:child_process';
import {readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';

/** The product this site documents, and the store its Android app is downloaded from. */
const APP = 'https://rentparty.aoneahsan.com';
const DOWNLOAD = 'https://play.google.com/store/apps/details?id=com.aoneahsan.rentparty';

/** An attribute's value in Docusaurus's minified output, quoted or bare. */
const attr = (tag: string, name: string): string | null =>
  new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`).exec(tag)?.slice(1).find((value) => value !== undefined) ?? null;

/** The words a person reads in a stretch of markup: tags, scripts and styles out, entities read. */
const wordsOf = (markup: string): string[] =>
  markup
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word));

/** A page's text, counted in words; a script written without spaces counts each two letters as one word. */
const wordCount = (markup: string): number =>
  wordsOf(markup).reduce((sum, word) => sum + (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(word) ? Math.ceil([...word].length / 2) : 1), 0);

/** The markup from a heading with this id to the next second-level heading. */
function section(html: string, id: string): string | null {
  const start = new RegExp(`<h2[^>]*\\sid=["']?${id}["'\\s>]`).exec(html)?.index;
  if (start === undefined) return null;
  const end = html.indexOf('<h2', start + 3);
  return html.slice(start, end < 0 ? undefined : end);
}

/**
 * Checks one language's built docs home against the docs-home standard.
 *
 * @param html - the built `index.html` of the language
 * @param where - the page's address, for the messages
 * @returns the problems found
 */
export function homeProblems(html: string, where: string): string[] {
  const problems: string[] = [];
  const article = /<article\b[\s\S]*?<\/article>/.exec(html)?.[0] ?? '';
  const words = wordCount(article);
  if (words < 500) problems.push(`its article has ${words} words; the docs home carries at least 500`);
  for (const [id, min, max] of [['start-here', 3, 5], ['popular-guides', 8, 12]] as const) {
    const part = section(article, id);
    const items = (part ?? '').match(/<li\b/g)?.length ?? 0;
    if (part === null) problems.push(`it has no #${id} section`);
    else if (items < min || items > max) problems.push(`#${id} lists ${items} items; it lists ${min} to ${max}`);
  }
  const blocks = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].flatMap(([, json = '']) => {
    try {
      return [JSON.parse(json) as Record<string, unknown>];
    } catch {
      return [];
    }
  });
  const faq = blocks.flatMap((block) => [block, ...((block['@graph'] as Record<string, unknown>[] | undefined) ?? [])]).filter((block) => block['@type'] === 'FAQPage');
  const asked = ((faq[0]?.['mainEntity'] as unknown[] | undefined) ?? []).length;
  if (faq.length !== 1 || asked < 4 || asked > 6) problems.push(`it marks ${faq.length} FAQPage(s) with ${asked} questions; it marks one with 4 to 6`);
  if (!/theme-last-updated[\s\S]{0,200}?<time\b/.test(html)) problems.push('it does not print the day its words last changed');
  const band = /<section\b[^>]*aria-labelledby=["']?docs-ecosystem-heading[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
  const hosts = new Set<string>();
  for (const [tag] of band.matchAll(/<a\b[^>]*>/g)) {
    const href = attr(tag, 'href') ?? '';
    if (!href.startsWith('https://')) continue;
    if (/nofollow|ugc|sponsored/.test(attr(tag, 'rel') ?? '')) problems.push(`More from Zaions: ${href} is not followed`);
    else hosts.add(new URL(href).host);
  }
  if (hosts.size < 8 || hosts.size > 12) problems.push(`More from Zaions links ${hosts.size} sibling products in the page file; it links 8 to 12`);
  const footer = /<footer\b[^>]*theme-layout-footer[\s\S]*?<\/footer>/.exec(html)?.[0] ?? '';
  const footerLinks = new Set([...footer.matchAll(/<a\b[^>]*>/g)].map(([tag]) => attr(tag, 'href') ?? ''));
  for (const [name, href] of [['home', APP], ['pricing', `${APP}/pricing`], ['download', DOWNLOAD]]) {
    if (!footerLinks.has(href)) problems.push(`its footer does not link the product's ${name} (${href})`);
  }
  return problems.map((problem) => `${where} docs home: ${problem}`);
}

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


/** A path into the owner's private records (the roster's old per-fact `source`), which no client script may carry. */
const PRIVATE_PATH = /production-projects\/|all-projects-brand-kits/;

/**
 * Every client script under the build (`build/**\/assets/js/*.js`, each language's included) that names a private
 * record path: the vendored roster keeps its facts and drops where they were read.
 */
export function privatePathProblems(buildDir: string): string[] {
  const scripts = (dir: string): string[] =>
    readdirSync(dir, {withFileTypes: true}).flatMap((entry) => {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) return scripts(file);
      return entry.name.endsWith('.js') && file.includes(`${path.sep}assets${path.sep}js${path.sep}`) ? [file] : [];
    });
  return scripts(buildDir)
    .filter((file) => PRIVATE_PATH.test(readFileSync(file, 'utf8')))
    .map((file) => `${path.relative(buildDir, file)} carries a private record path (production-projects/ or all-projects-brand-kits)`);
}

/** Whether an `<a>` tag's href is exactly `url`, quoted or not. */
const linksTo = (tag: string, url: string): boolean =>
  [`href="${url}"`, `href='${url}'`, `href=${url} `, `href=${url}>`].some((form) => tag.includes(form));

/** Rent Party's page on the owner's portfolio (rentparty#1: product ⇄ docs ⇄ portfolio). */
export const PORTFOLIO_PAGE_URL = 'https://aoneahsan.com/projects/com.aoneahsan.rentparty';

/**
 * Every built page (redirect stubs aside) whose footer lacks a followed link to Rent Party's portfolio page, so the
 * docs home and every guide link the portfolio, as the app's pages do.
 */
export function portfolioProblems(buildDir: string): string[] {
  const pages = (dir: string): string[] =>
    readdirSync(dir, {withFileTypes: true}).flatMap((entry) => {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) return entry.name === 'assets' ? [] : pages(file);
      return entry.name.endsWith('.html') ? [file] : [];
    });
  return pages(buildDir).flatMap((file) => {
    const html = readFileSync(file, 'utf8');
    if (/http-equiv=["']?refresh/i.test(html)) return [];
    // a guide's own `<footer>` (its edit date) comes first; the site footer is the page's last one
    const footer = [...html.matchAll(/<footer\b[\s\S]*?<\/footer>/g)].at(-1)?.[0] ?? '';
    const followed = [...footer.matchAll(/<a\b[^>]*>/g)].some(
      // the built HTML is minified, so an attribute may come without quotes
      ([tag]) => linksTo(tag, PORTFOLIO_PAGE_URL) && !/\brel=["']?[^"'>]*nofollow/.test(tag),
    );
    return followed ? [] : [`${path.relative(buildDir, file)}: its footer has no followed link to ${PORTFOLIO_PAGE_URL}`];
  });
}
