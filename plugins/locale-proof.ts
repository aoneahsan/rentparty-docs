/**
 * Blocks release builds that still carry a copied English player guide, blog post, navbar or footer label, a word of
 * the site's own components that a language's `code.json` lacks or leaves in English, or bold that the language's
 * punctuation keeps from closing (ISSUE-037), or Chinese set solid against a Latin letter or a digit (ISSUE-038).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { LoadContext, Plugin } from '@docusaurus/types';
import { codeWords } from './code-words';
import { unspacedHanLatin, unspacedHanLatinJson } from './han-latin';
import { unclosableBold } from './markdown-bold';

const GROUPS = [
  ['docusaurus-plugin-content-docs/current', 'docs'],
  ['docusaurus-plugin-content-blog', 'blog'],
] as const;

function articles(folder: string): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const name = path.join(folder, entry.name);
    if (entry.isDirectory()) return articles(name);
    return /\.mdx?$/.test(entry.name) ? [name] : [];
  });
}

/** Every solid Chinese–Latin join in a language's pages and translation files, as `file line: "excerpt"`. */
function hanLatinJoins(folder: string): string[] {
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? files(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
  return files(folder).flatMap((file) => {
    const relative = path.relative(folder, file);
    // the records the docs never publish (docusaurus.config.ts excludes them)
    if (/(?:^|[\\/])(?:(?:MANUAL-TASKS|PACKAGES)\.md$|search-consoles[\\/])/.test(relative)) return [];
    const text = readFileSync(file, 'utf8');
    if (/\.mdx?$/.test(file)) return unspacedHanLatin(text).map((hit) => `${relative} ${hit}`);
    if (file.endsWith('.json')) return unspacedHanLatinJson(text).map((hit) => `${relative} ${hit}`);
    return [];
  });
}

/** Prose blocks large enough to be authored copy, excluding front matter and fenced examples. */
function proseBlocks(markdown: string): Set<string> {
  const body = markdown
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
    .replace(/```[\s\S]*?```/g, '');
  return new Set(body.split(/\r?\n\s*\r?\n/)
    .map((block) => block.trim().replace(/\s+/g, ' '))
    .filter((block) => block.length >= 60 &&
      (block.match(/[A-Za-z]{3,}/g)?.length ?? 0) >= 8 &&
      !/^(?:import\s|<|\||\{|#)/.test(block)));
}

/** Titles and descriptions are indexed copy, even when the body has been translated. */
function copiedMetadata(source: string, translated: string): string | null {
  const frontMatter = (text: string): string => /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  const english = frontMatter(source);
  const target = frontMatter(translated);
  for (const field of ['title', 'description', 'sidebar_label']) {
    const pattern = new RegExp(`^${field}:[ \\t]*(.+)$`, 'm');
    const plain = (value: string | undefined): string | undefined =>
      value?.trim().replace(/^(?:"([\s\S]*)"|'([\s\S]*)')$/, '$1$2');
    const original = plain(pattern.exec(english)?.[1]);
    const answer = plain(pattern.exec(target)?.[1]);
    if (original === undefined || answer === undefined || original !== answer) continue;
    if (original.length >= 25 && (original.match(/[A-Za-z]{3,}/g)?.length ?? 0) >= 4) return field;
  }
  return null;
}

/** Names every language writes as they are: the brand, the store and the files a reader opens. */
const SHARED_NAMES = new Set(['Rent Party', 'Google Play', 'sitemap.xml', 'llms.txt', 'feed.xml']);

/** Words a language spells exactly as English does, so a match there is a translation. */
const SAME_WORD: Readonly<Record<string, ReadonlySet<string>>> = {
  es: new Set(['No', 'Plan']),
  fr: new Set(['Site', 'Documentation', '1 page|{count} pages']),
  'pt-BR': new Set(['Site', 'Feed']),
};

/**
 * The navbar and footer labels a locale still shows in English. Their keys carry the English label (`item.label.Help`,
 * `link.title.Legal`), and the title and credit line come from the config, so no English catalogue is needed.
 *
 * @param params.siteDir - the site root
 * @param params.locale - the locale being built
 * @param params.english - the English navbar title and footer credit from `docusaurus.config.ts`
 * @returns one `file :: key` entry per label still in English
 */
function englishThemeLabels(params: {
  siteDir: string;
  locale: string;
  english: { title?: string; copyright?: string };
}): string[] {
  const { siteDir, locale, english } = params;
  const sameWord = SAME_WORD[locale] ?? new Set<string>();
  const left: string[] = [];
  for (const file of ['navbar.json', 'footer.json']) {
    const target = path.join(siteDir, 'i18n', locale, 'docusaurus-theme-classic', file);
    if (!existsSync(target)) {
      left.push(`${file} is missing`);
      continue;
    }
    const entries = JSON.parse(readFileSync(target, 'utf8')) as Record<string, { message: string }>;
    for (const [key, { message }] of Object.entries(entries)) {
      const label = /^(?:item\.label|link\.title|link\.item\.label)\.(.+)$/.exec(key)?.[1];
      const source = key === 'title' ? english.title : key === 'copyright' ? english.copyright : label;
      if (source === undefined || message !== source) continue;
      if (SHARED_NAMES.has(source) || sameWord.has(source)) continue;
      left.push(`${file} :: ${key}`);
    }
  }
  return left;
}

/**
 * The words of the site's own components (the More from Zaions band, the apps cards, the feed, sitemap and comparison
 * pages, the language control) that a locale's `code.json` lacks or still holds in English. A missing entry prints the
 * English fallback on the translated page.
 *
 * @param params.siteDir - the site root
 * @param params.locale - the locale being built
 * @returns one `code.json :: id` entry per word still in English, marked `(missing)` when there is no entry at all
 */
function englishCodeWords(params: { siteDir: string; locale: string }): string[] {
  const { siteDir, locale } = params;
  const target = path.join(siteDir, 'i18n', locale, 'code.json');
  if (!existsSync(target)) return ['code.json is missing'];
  const entries = JSON.parse(readFileSync(target, 'utf8')) as Record<string, { message: string } | undefined>;
  const sameWord = SAME_WORD[locale] ?? new Set<string>();
  const left: string[] = [];
  for (const [id, english] of codeWords(siteDir)) {
    if (english !== undefined && SHARED_NAMES.has(english)) continue;
    const entry = entries[id];
    if (entry === undefined) left.push(`code.json :: ${id} (missing)`);
    else if (english !== undefined && entry.message === english && !sameWord.has(english)) left.push(`code.json :: ${id}`);
  }
  return left;
}

/** Each current locale is checked independently, so a translator can build its own completed locale. */
export default function localeProof(context: LoadContext): Plugin {
  return {
    name: 'locale-proof',
    async loadContent() {
      const locale = context.i18n.currentLocale;
      if (locale === context.i18n.defaultLocale) return null;
      const themeConfig = context.siteConfig.themeConfig as {
        navbar?: { title?: string };
        footer?: { copyright?: string };
      };
      const englishLabels = [
        ...englishThemeLabels({
          siteDir: context.siteDir,
          locale,
          english: { title: themeConfig.navbar?.title, copyright: themeConfig.footer?.copyright },
        }),
        ...englishCodeWords({ siteDir: context.siteDir, locale }),
      ];
      if (englishLabels.length > 0) {
        throw new Error(`locale-proof: ${locale} still shows English in ${englishLabels.join(', ')}`);
      }
      for (const [translatedPart, sourcePart] of GROUPS) {
        const sourceFolder = path.join(context.siteDir, sourcePart);
        const targetFolder = path.join(context.siteDir, 'i18n', locale, translatedPart);
        for (const source of articles(sourceFolder)) {
          const relative = path.relative(sourceFolder, source);
          if (sourcePart === 'docs' &&
              (['MANUAL-TASKS.md', 'PACKAGES.md'].includes(relative) || relative.startsWith(`search-consoles${path.sep}`))) continue;
          const target = path.join(targetFolder, relative);
          if (!existsSync(target)) throw new Error(`locale-proof: ${locale} is missing ${relative}`);
          const english = readFileSync(source, 'utf8');
          const translation = readFileSync(target, 'utf8');
          if (translation === english) {
            throw new Error(`locale-proof: ${locale}/${relative} is still the English source`);
          }
          const metadata = copiedMetadata(english, translation);
          if (metadata !== null) {
            throw new Error(`locale-proof: ${locale}/${relative} keeps the English ${metadata}`);
          }
          const targetBlocks = proseBlocks(translation);
          if ([...proseBlocks(english)].some((block) => targetBlocks.has(block))) {
            throw new Error(`locale-proof: ${locale}/${relative} still contains an English prose block`);
          }
          const bold = unclosableBold(translation);
          if (bold.length > 0) {
            throw new Error(`locale-proof: ${locale}/${relative} has bold its punctuation keeps from closing, ${bold.join(', ')}`);
          }
        }
      }
      // Chinese spaces every join with a Latin letter or a digit, as the game's own words do (ISSUE-038)
      if (locale === 'zh-Hans') {
        const joins = hanLatinJoins(path.join(context.siteDir, 'i18n', locale));
        if (joins.length > 0) {
          const more = joins.length > 6 ? ` and ${joins.length - 6} more` : '';
          throw new Error(`locale-proof: ${locale} sets Chinese solid against Latin in ${joins.slice(0, 6).join('; ')}${more}`);
        }
      }
      return null;
    },
  };
}
