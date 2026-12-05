/**
 * The blog plugin titles the feed links in every page's head "<feed title> RSS Feed" and "<feed title> Atom Feed", with
 * the English word fixed in its code (@docusaurus/plugin-content-blog 3.10.2, `feed.js`). In the other nine languages the
 * feed title is already translated, so the links keep it and name the format only: "Nouveautés de la documentation
 * Rent Party (RSS)", with full-width brackets in Chinese and Japanese. The minified pages leave `type` unquoted, so the
 * pattern takes either form. Recheck on every Docusaurus upgrade; delete this once the plugin lets a site word these
 * titles.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const FEED_LINK_TITLE = /(<link\b[^>]*\btype=["']?application\/(?:rss|atom)\+xml["']?[^>]*\btitle="[^"]*?) (RSS|Atom) Feed"/g;
const FULL_WIDTH = new Set(['zh-Hans', 'ja']);

/**
 * Rewrites the feed link titles in every page of one built language.
 *
 * @param outDir - that language's build folder (`build/<locale>`)
 * @param locale - the language built into it
 * @returns how many pages changed
 */
export async function localizeFeedLinks(outDir: string, locale: string): Promise<number> {
  const format = FULL_WIDTH.has(locale) ? '$1（$2）"' : '$1 ($2)"';
  const entries = await readdir(outDir, { recursive: true, withFileTypes: true });
  const pages = entries.filter((entry) => entry.isFile() && entry.name.endsWith('.html'));
  const changed = await Promise.all(pages.map(async (entry) => {
    const file = path.join(entry.parentPath, entry.name);
    const html = await readFile(file, 'utf8');
    const next = html.replace(FEED_LINK_TITLE, format);
    if (next === html) return false;
    await writeFile(file, next, 'utf8');
    return true;
  }));
  return changed.filter(Boolean).length;
}
