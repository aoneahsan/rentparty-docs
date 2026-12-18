/**
 * The pieces a search result's line is cut at. The search plugin shows the found word with as many whole pieces around it
 * as fit, and its own splitter knew ASCII letters only: a Russian or Arabic sentence was one piece too long to show, so
 * every result read "…аукцион…", and a French line could end inside a word. `plugins/search-words.ts` puts this in its
 * place in the site's bundle.
 *
 * A piece is a word, what stands between two words, or one character of Chinese or Japanese, which put no space between
 * words.
 */
const PIECE =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|(?:(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])[\p{L}\p{M}\p{N}_])+|[^\p{L}\p{M}\p{N}_]+/gu;

/**
 * Splits a line into pieces that make the line again when joined.
 *
 * @param content - the text of the line
 * @returns its pieces, in order
 */
export function looseTokenize(content: string): string[] {
  return content.match(PIECE) ?? [];
}
