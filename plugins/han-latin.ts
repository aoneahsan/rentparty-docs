/**
 * Finds Chinese set solid against a Latin letter or a digit (ISSUE-038). The zh-Hans standard puts one half-width
 * space at every such join ("使用 Zaions 账户"), as the game's own words do; the guide had set 1,557 of them solid.
 * Only prose is judged: code, link targets, URLs, tags, heading ids, MDX imports, front matter other than the titles,
 * a placeholder's own edge (its value decides) and Chinese dates ("2026年11月25日") are left out.
 */

const JOIN = /\p{Script=Han}[A-Za-z0-9]|[A-Za-z0-9]\p{Script=Han}/u;
/** Stands in for what is not prose: neither Chinese nor Latin, so it never makes or hides a join. */
const MASK = '\u2060';
const PROSE_KEYS = /^(?:title|description|sidebar_label|keywords):/;

/**
 * One line of Markdown or MDX with everything that is not prose masked. A tag is taken out rather than masked: the
 * words either side of `<strong>` meet on the page.
 */
function prose(line: string): string {
  return line
    .replace(/`[^`]*`/g, MASK)
    .replace(/\]\([^)]*\)/g, `]${MASK}`)
    .replace(/https?:\/\/\S+/g, MASK)
    .replace(/<[^>]*>/g, '')
    .replace(/\{#[^}]*\}/g, MASK)
    .replace(/\{[A-Za-z0-9_]+\}/g, MASK)
    .replace(/\d+(?=[年月日])|(?<=[年月])\d+/g, MASK);
}

/** The join in a masked line, with a few characters either side for the message. */
function excerpt(text: string): string | null {
  const hit = JOIN.exec(text);
  if (hit === null) return null;
  const chars = Array.from(text.slice(Math.max(0, hit.index - 8), hit.index + 10));
  return chars.join('').replaceAll(MASK, '…');
}

/**
 * Every solid Chinese–Latin join in a Markdown or MDX page.
 *
 * @param markdown - the page's text
 * @returns one `line N: "excerpt"` entry per line holding a join, empty when every join is spaced
 */
export function unspacedHanLatin(markdown: string): string[] {
  const found: string[] = [];
  const lines = markdown.split(/\r?\n/);
  const front = /^---\s*$/.test(lines[0] ?? '') ? lines.indexOf('---', 1) : -1;
  let fenced = false;
  lines.forEach((line, index) => {
    if (index <= front) {
      if (index === 0 || index === front || !PROSE_KEYS.test(line)) return;
    } else if (/^\s*(?:```|~~~)/.test(line)) {
      fenced = !fenced;
      return;
    } else if (fenced || /^(?:import|export)\s/.test(line)) return;
    const hit = excerpt(prose(index <= front ? line.replace(/^[a-z_]+:/, '') : line));
    if (hit !== null) found.push(`line ${index + 1}: "${hit}"`);
  });
  return found;
}

/**
 * Every solid join in a translation JSON file's visible words: each `message` (code.json, the theme and blog files)
 * and each `label` (a docs folder's `_category_.json`). Descriptions are notes to translators, never shown.
 *
 * @param json - the file's text
 * @returns one `key: "excerpt"` entry per word holding a join
 */
export function unspacedHanLatinJson(json: string): string[] {
  const found: string[] = [];
  const walk = (value: unknown, key: string): void => {
    if (typeof value === 'string') {
      const leaf = key.split('.').at(-1);
      if (leaf !== 'message' && leaf !== 'label') return;
      const hit = excerpt(prose(value));
      if (hit !== null) found.push(`${key}: "${hit}"`);
    } else if (value !== null && typeof value === 'object') {
      for (const [name, child] of Object.entries(value)) walk(child, key === '' ? name : `${key}.${name}`);
    }
  };
  walk(JSON.parse(json) as unknown, '');
  return found;
}
