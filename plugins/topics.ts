/**
 * The site's topics: what a page or a post is about, in every language.
 *
 * - `docs/topics.yml` gives each topic its words, one line a language. A page names its topics in its `topics:` front
 *   matter, by key, and `/sitemap` prints them as its chips.
 * - `blog/topics.yml` names each post's topics by the post's file name, for every language at once. The feeds print them
 *   as the item's categories. They stay out of the posts because a post is dated by its file's last change.
 *
 * Both are read as plain lines, so a topic nobody named or a language with no word for one stops the build by name.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const read = (...file: readonly string[]): string[] =>
  readFileSync(path.join(process.cwd(), ...file), 'utf8').split(/\r?\n/);

/** Topic key, then language, to the word for it. */
const WORDS: ReadonlyMap<string, ReadonlyMap<string, string>> = (() => {
  const topics = new Map<string, Map<string, string>>();
  let words = new Map<string, string>();
  for (const line of read('docs', 'topics.yml')) {
    const key = /^([a-z][a-z-]*):\s*$/.exec(line)?.[1];
    if (key !== undefined) topics.set(key, (words = new Map()));
    const [, locale, word] = /^\s+([A-Za-z-]+):\s*(\S.*?)\s*$/.exec(line) ?? [];
    if (locale !== undefined && word !== undefined) words.set(locale, word);
  }
  return topics;
})();

/** A post's file name, without its ending, to its topics' keys. */
const POSTS: ReadonlyMap<string, readonly string[]> = new Map(
  read('blog', 'topics.yml').flatMap((line) => {
    const [, post, keys] = /^([\w-]+):\s*\[(.*)\]\s*$/.exec(line) ?? [];
    return post === undefined || keys === undefined ? [] : [[post, keys.split(',').map((key) => key.trim())] as const];
  })
);

/**
 * The words for some topics.
 *
 * @param params.keys - topic keys from `docs/topics.yml`
 * @param params.locale - the language being built
 * @returns the words, in the keys' order
 * @throws naming the topic, when the file has no such topic or no word for it in that language
 */
export function topicWords({ keys, locale }: { keys: readonly string[]; locale: string }): string[] {
  return keys.map((key) => {
    const word = WORDS.get(key)?.get(locale);
    if (word === undefined) throw new Error(`topics: docs/topics.yml has no ${locale} word for "${key}".`);
    return word;
  });
}

/**
 * A page's topics, as its front matter names them.
 *
 * @param frontMatter - the page's front matter
 * @returns the keys, none when the page names none
 */
export function pageTopics(frontMatter: object): string[] {
  const { topics } = frontMatter as { topics?: unknown };
  return Array.isArray(topics) ? topics.map(String) : [];
}

/**
 * A post's topics.
 *
 * @param source - the post's file, in any language (`@site/blog/2026-10-08-….md`)
 * @returns the keys, none when `blog/topics.yml` has no line for it
 */
export function postTopics(source: string): readonly string[] {
  return POSTS.get(path.posix.basename(source).replace(/\.mdx?$/, '')) ?? [];
}
