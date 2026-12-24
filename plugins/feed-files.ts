/**
 * The blog's feed files, finished once the blog plugin has written them (`./site-pages.ts` calls this last):
 *
 * - every item of `blog/rss.xml` and every entry of `blog/atom.xml` names its post's topics, in the language being built
 *   (SA-RENTPARTY-014). The blog plugin writes categories from tags alone, and the site has none: their pages were
 *   retired (SA-P32);
 * - the RSS feed is copied to `/feed.xml` with its own self link, so the two never disagree.
 */
import { access, copyFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { BlogContent } from '@docusaurus/plugin-content-blog';
import { routeKey } from './served-href';
import { readWritten } from './sitemap-dates';
import { postTopics, topicWords } from './topics';

const ATOM_NAMESPACE = 'http://www.w3.org/2005/Atom';

/** The docs' address until 2026-12-24, and the posts published there. Feed readers know each one by the id it had. */
const FIRST_ORIGIN = 'https://rentparty-docs.aoneahsan.com';
const POSTS_FROM_FIRST_ORIGIN = ['rent-party-docs-are-here', 'table-records-coins-and-community', 'table-life-and-ten-languages'];

/** Gives those posts their published id back, or every reader shows them as new. Their links keep the current address. */
export function keepFirstPostIds(xml: string): string {
  return xml.replace(/<(guid|id)\b[^>]*>https:\/\/[^/<]+(\/[^<]*)<\/\1>/g, (whole: string, tag: string, route: string) => {
    if (!POSTS_FROM_FIRST_ORIGIN.some((slug) => route.replace(/\/$/, '').endsWith(`/${slug}`))) return whole;
    return `<${tag}${tag === 'guid' ? ' isPermaLink="false"' : ''}>${FIRST_ORIGIN}${route}</${tag}>`;
  });
}

/** What each post is about: its topics' words by its route, slashless. */
export type FeedTopics = ReadonlyMap<string, readonly string[]>;

/**
 * Escapes a value for an XML attribute in double quotes.
 *
 * @param value - the raw value
 * @returns the escaped value
 */
function escapeXmlAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

/**
 * Every post's topics in one language: the categories it carries in the feeds.
 *
 * @param blog - the blog plugin's loaded content
 * @param locale - the language being built
 * @returns the topics' words by the post's route
 */
export function feedTopics(blog: BlogContent, locale: string): FeedTopics {
  return new Map(
    blog.blogPosts.map(({ metadata }) => [
      routeKey(metadata.permalink),
      topicWords({ keys: postTopics(metadata.source), locale }),
    ])
  );
}

/**
 * A feed with each post's topics as its categories. An Atom category has a `term` every reader can show and a `label`
 * the format keeps for words people read; both are the topic's word.
 *
 * @param feed - the blog's `rss.xml` or `atom.xml`
 * @param topics - each post's topics, by its route
 * @returns the feed, each item or entry ending in one `<category>` per topic
 */
export function withCategories(feed: string, topics: FeedTopics): string {
  return feed.replace(/<(item|entry)>[\s\S]*?<\/\1>/g, (post: string, element: string) => {
    const [, rssLink, atomLink] = /<link>([^<]+)<\/link>|<link href="([^"]+)"/.exec(post) ?? [];
    const link = rssLink ?? atomLink;
    const words = link === undefined ? [] : (topics.get(routeKey(new URL(link).pathname)) ?? []);
    const indent = element === 'item' ? '        ' : '    ';
    const categories = words.map(escapeXmlAttribute).map((word) =>
      element === 'item' ? `<category>${word}</category>` : `<category term="${word}" label="${word}"/>`
    );
    const ending = [...categories.map((category) => `    ${category}`), `</${element}>`];
    return post.replace(/\s*<\/(?:item|entry)>$/, () => ending.map((line) => `\n${indent}${line}`).join(''));
  });
}

/**
 * The blog's RSS feed, made to live at the site root: a stylesheet reference relative to the blog folder (which would
 * miss from the root) made absolute, the Atom namespace declared, and one `atom:link rel="self"` naming the file's
 * own address. Items, dates and categories stay exactly as the blog's feed has them.
 *
 * @param params.rss - the blog's `rss.xml`
 * @param params.selfUrl - the root feed's absolute address
 * @param params.stylesheetDir - the blog folder's path from the site root, ending in `/`
 * @returns the root feed
 * @throws when the feed is not in the shape this copy expects, so a broken `feed.xml` is never written
 */
export function rootFeed({
  rss,
  selfUrl,
  stylesheetDir,
}: {
  readonly rss: string;
  readonly selfUrl: string;
  readonly stylesheetDir: string;
}): string {
  const selfLink = `<atom:link href="${escapeXmlAttribute(selfUrl)}" rel="self" type="application/rss+xml"/>`;
  const withStylesheet = rss.replace(
    /(<\?xml-stylesheet\b[^?]*?\bhref=)(["'])(.*?)\2/g,
    (_match, head: string, quote: string, href: string) =>
      `${head}${quote}${/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(href) ? href : stylesheetDir + href}${quote}`
  );
  const withNamespace = /<rss\b[^>]*\bxmlns:atom=/.test(withStylesheet)
    ? withStylesheet
    : withStylesheet.replace(/<rss\b([^>]*)>/, `<rss$1 xmlns:atom="${ATOM_NAMESPACE}">`);
  const feed = withNamespace
    .replace(/\s*<atom:link\b[^>]*\brel="self"[^>]*\/>/g, '')
    .replace(/<channel>/, `<channel>\n        ${selfLink}`);
  const selfLinks = feed.match(/<atom:link\b[^>]*\brel="self"/g) ?? [];
  if (selfLinks.length !== 1 || !feed.includes(selfLink) || !/<rss\b[^>]*\bxmlns:atom=/.test(feed)) {
    throw new Error('feed-files: the blog RSS feed is not in the shape feed.xml is copied from; feed.xml was not written.');
  }
  return feed;
}

/**
 * Finishes one language's feed files in its build folder.
 *
 * @param params.outDir - that language's build folder
 * @param params.base - its path from the site root, with no slash at the end (`''` or `/fr`)
 * @param params.blogPath - the blog's route inside it, with a leading slash
 * @param params.siteUrl - the site's origin
 * @param params.locale - the language being built
 * @param params.topics - each post's topics, by its route
 * @throws when a feed is missing or not in the shape these edits expect
 */
export async function finishFeeds({
  outDir,
  base,
  blogPath,
  siteUrl,
  locale,
  topics,
}: {
  readonly outDir: string;
  readonly base: string;
  readonly blogPath: string;
  readonly siteUrl: string;
  readonly locale: string;
  readonly topics: FeedTopics;
}): Promise<void> {
  const blogDir = path.join(outDir, blogPath);
  const atomPath = path.join(blogDir, 'atom.xml');
  const atom = await readWritten(atomPath, '</feed>', "The blog's Atom feed (feedOptions.type)");
  await writeFile(atomPath, keepFirstPostIds(withCategories(atom, topics)), 'utf8');

  const rssPath = path.join(blogDir, 'rss.xml');
  const written = await readWritten(rssPath, '</rss>', "The blog's RSS feed (feedOptions.type)");
  const language = locale === 'en' ? 'en-US' : locale;
  const inLanguage = written.replace(/<language>[^<]*<\/language>/, `<language>${language}</language>`);
  if (!inLanguage.includes(`<language>${language}</language>`)) {
    throw new Error('feed-files: RSS channel has no language field.');
  }
  const rss = keepFirstPostIds(withCategories(inLanguage, topics));
  await writeFile(rssPath, rss, 'utf8');
  const feed = rootFeed({ rss, selfUrl: new URL(`${base}/feed.xml`, siteUrl).href, stylesheetDir: `${base}${blogPath}/` });
  await writeFile(path.join(outDir, 'feed.xml'), feed, 'utf8');
  // The feed's stylesheet loads its CSS by a relative address, which from the root feed reads the root: give it the
  // blog's copy there, so /feed.xml opened in a browser is styled as /blog/rss.xml is.
  const css = path.join(blogDir, 'rss.css');
  const hasCss = await access(css).then(() => true, () => false);
  if (hasCss) await copyFile(css, path.join(outDir, 'rss.css'));
}
