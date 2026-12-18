/**
 * Search in all ten languages. The search plugin (@easyops-cn/docusaurus-search-local 0.55.3) splits a page at its
 * spaces and trims every piece to ASCII letters, so Chinese, Hindi, Arabic, Russian, Japanese and Urdu pages left no
 * word of their own in the index, and a search for one found nothing. The plugin's `language` option can't mend that
 * here: it is read once per process, and one build makes every language.
 *
 * So this plugin builds each language's index again, from the lines the search plugin listed, with the words
 * `Intl.Segmenter` finds: it knows the letters of each script, and splits Chinese and Japanese, which put no space
 * between words, by dictionary. The file keeps its shape, so the search field's own script reads it unchanged. It also
 * gives that script the splitter in `src/search/excerpt-pieces.ts` for the lines it shows.
 * `./seo-contract.mts` fails a build whose index can't find a page by its title. Recheck on every upgrade of the search
 * plugin, and delete this file once its own index passes that check in every language.
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { LoadContext, Plugin } from '@docusaurus/types';
import lunr from 'lunr';
import { readWritten } from './sitemap-dates';

/** One line of a page a search can find: its title, a heading, its description or a section's text. */
interface SearchLine {
  /** The line's number, which the index gives back. */
  readonly i: number;
  readonly t: string;
}

/** `search-index.json`: the lines of each kind, with the index made from them. */
type SearchIndexFile = readonly { readonly documents: readonly SearchLine[]; readonly index: object }[];

/** A word as it is searched for, and where it stands in its line. */
interface Word {
  readonly text: string;
  readonly start: number;
  readonly length: number;
}

const SEGMENTER = new Intl.Segmenter('en', { granularity: 'word' });

/** One run of letters or digits inside a word that joins several: `l’enchère`, `Party’s`, `richup.io`. */
const RUN = /[\p{L}\p{M}\p{N}]+/gu;

/** Arabic's article, with the "and", "with" or "for" that leans on it: readers search for the word without it. */
const ARTICLE = /^[وف]?(?:[بك]?ال|لل)(?=.{3})/u;

/** A single kana: a particle or an ending, which says nothing about a page. */
const LONE_KANA = /^\p{Script=Hiragana}$/u;

/** Where the search plugin keeps its own splitter for the lines it shows. A build stops here if an upgrade moves it. */
const PLUGIN_PIECES = '@easyops-cn/docusaurus-search-local/dist/client/client/utils/looseTokenize.js';

/**
 * The words that find a line: each word as it is written, and the part of it a reader may type alone.
 *
 * @param line - a title, a heading or a section's text
 * @param locale - the language it is written in
 * @returns the words, lowercase, in the line's order
 */
export function wordsOf(line: string, locale: string): Word[] {
  return [...SEGMENTER.segment(line)].flatMap(({ segment, index, isWordLike }) => {
    if (isWordLike !== true || LONE_KANA.test(segment)) return [];
    const word = (text: string, at: number): Word => ({ text: text.toLowerCase(), start: index + at, length: text.length });
    const runs = [...segment.matchAll(RUN)].map((run) => word(run[0], run.index));
    const parts = runs.length > 1 ? runs.filter((run) => run.length > 1) : [];
    const article = locale === 'ar' ? ARTICLE.exec(segment)?.[0].length : undefined;
    if (article !== undefined) parts.push(word(segment.slice(article), article));
    return [word(segment, 0), ...parts];
  });
}

/**
 * An index of some lines by every word in them. The stop words and the stemmer are the search plugin's own, because its
 * script treats what a reader types the same way.
 *
 * @param lines - the lines of one kind
 * @param locale - the language they are written in
 * @returns the index
 */
function indexOf(lines: readonly SearchLine[], locale: string): lunr.Index {
  const split = (line: unknown): lunr.Token[] =>
    wordsOf(String(line), locale).map(({ text, start, length }, index) => new lunr.Token(text, { position: [start, length], index }));
  return lunr(function () {
    // lunr's own splitter also says what it splits at; this one goes by the language, so it only carries that along.
    this.tokenizer = Object.assign(split, { separator: lunr.tokenizer.separator });
    // The trimmer cuts every letter that is not ASCII, and these are words already.
    this.pipeline.remove(lunr.trimmer);
    this.ref('i');
    this.field('t');
    this.metadataWhitelist = ['position'];
    for (const { i, t } of lines) this.add({ i: String(i), t });
  });
}

/**
 * The plugin: once the search plugin has written a language's index, writes it again with that language's words, and has
 * the site's bundle cut the lines a search shows between words.
 *
 * @param context - the site as Docusaurus loaded it for the language being built
 * @returns the plugin
 */
export default function searchWords({ i18n, siteDir }: LoadContext): Plugin {
  return {
    name: 'search-words',
    configureWebpack: () => ({
      resolve: { alias: { [require.resolve(PLUGIN_PIECES)]: path.join(siteDir, 'src/search/excerpt-pieces.ts') } },
    }),
    async postBuild({ outDir }) {
      const file = path.join(outDir, 'search-index.json');
      const written = await readWritten(file, '"]}}]', 'The search plugin');
      const kinds = (JSON.parse(written) as SearchIndexFile).map(({ documents }) => ({
        documents,
        index: indexOf(documents, i18n.currentLocale),
      }));
      await writeFile(file, JSON.stringify(kinds), 'utf8');
    },
  };
}
