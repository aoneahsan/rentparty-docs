/**
 * The site-pages plugin: the pages people use to find everything on the site (`/sitemap`, `/feed`), and the feed
 * file machines read at the site root (`/feed.xml`).
 *
 * - `allContentLoaded` reads what the docs and blog plugins loaded (each page's title, description and tags, the
 *   sidebar's order, the posts), writes it once as JSON and adds both routes. Docusaurus prerenders them, so every
 *   card and post is in the built HTML before any script runs.
 * - `postBuild` first fails the build when a client script carries this machine's folders (`./local-paths.ts`), then
 *   writes the text files assistants read (`./llms-full.ts`, `./llms-index.ts`, `pricing.md`) and finishes the blog's
 *   feeds (`./feed-files.ts`).
 * - `withLastmod` gives every sitemap URL a date; the sitemap plugin's `createSitemapItems` calls it. Languages and
 *   their dates in the root sitemap: `./sitemap-dates.ts`.
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { BlogContent } from '@docusaurus/plugin-content-blog';
import type { LoadedContent as DocsContent } from '@docusaurus/plugin-content-docs';
import type { AllContent, LoadContext, Plugin, PluginModule } from '@docusaurus/types';
import { APPS_LASTMOD } from '../src/data/platforms';
import { feedTopics, finishFeeds, type FeedTopics } from './feed-files';
import { localizeFeedLinks } from './feed-links';
import { writeLlmsFull } from './llms-full';
import { writeLlmsIndex } from './llms-index';
import { assertNoLocalPaths } from './local-paths';
import { routeKey, servedHref } from './served-href';
import { copyLocaleDates, LOCALE_RELEASE_DAY, localeOf } from './sitemap-dates';
import { pageTopics, topicWords } from './topics';

export { withLocaleAlternates } from './sitemap-dates';

/** One page as its `/sitemap` card shows it: its own title, description and tag labels. */
export interface SitePage {
  readonly permalink: string;
  readonly title: string;
  readonly description: string;
  readonly tags: readonly string[];
}

/** A blog post, with the day it was published (`YYYY-MM-DD`, UTC). */
export interface SitePost extends SitePage {
  readonly date: string;
}

/**
 * Pages in sidebar order. The sidebar's top-level pages share one group (`kind: 'docs'`); each top-level category
 * is its own group and carries the category's own label.
 */
export type SiteGroup =
  | { readonly kind: 'docs'; readonly key: string; readonly pages: readonly SitePage[] }
  | {
      readonly kind: 'category';
      readonly key: string;
      readonly label: string;
      readonly pages: readonly SitePage[];
    };

/** What `/sitemap` and `/feed` draw, written once per build. */
export interface SitePagesData {
  readonly groups: readonly SiteGroup[];
  /** The blog's list page. */
  readonly blog: SitePage;
  /** Every listed post, newest first. */
  readonly posts: readonly SitePost[];
}

export interface SitePagesOptions {
  /** The blog's route from the site root, with a leading slash: the blog plugin's `routeBasePath`. */
  readonly blogPath: string;
}

type DocsVersion = DocsContent['loadedVersions'][number];
type DocMetadata = DocsVersion['docs'][number];
type SidebarItem = DocsVersion['sidebars'][string][number];
type SidebarCategory = Extract<SidebarItem, { type: 'category' }>;

const DOCS_PLUGIN = 'docusaurus-plugin-content-docs';
const BLOG_PLUGIN = 'docusaurus-plugin-content-blog';

/**
 * A doc as its card shows it.
 *
 * @param doc - the docs plugin's metadata for one page
 * @param locale - the language being built
 * @returns the page's permalink, title, description and topics
 */
function docPage(doc: DocMetadata, locale: string): SitePage {
  return {
    permalink: doc.permalink,
    title: doc.title,
    description: doc.description,
    // Topics are front matter, not tag routes: the /tags/* pages were retired (rentparty-docs#1, SA-P32).
    tags: topicWords({ keys: pageTopics(doc.frontMatter), locale }),
  };
}

/**
 * Reads the sidebar into groups in the order a reader meets them: the top-level pages together, each top-level
 * category apart (its index page first, then its pages, nested categories included). A listed doc that no sidebar
 * shows still joins the top-level group, so every doc in `sitemap.xml` has a card.
 *
 * @param version - the docs version the site shows
 * @param locale - the language being built
 * @returns the non-empty groups, each page once
 */
function docsGroups(version: DocsVersion, locale: string): SiteGroup[] {
  const docsById = new Map(version.docs.filter((doc) => !doc.unlisted).map((doc) => [doc.id, doc]));
  const seen = new Set<string>();
  const groups: SiteGroup[] = [];
  let topLevel: SitePage[] | undefined;

  const topLevelPages = (): SitePage[] => {
    if (topLevel === undefined) {
      topLevel = [];
      groups.push({ kind: 'docs', key: 'docs', pages: topLevel });
    }
    return topLevel;
  };
  const add = (page: SitePage, into: SitePage[]): void => {
    if (seen.has(page.permalink)) return;
    seen.add(page.permalink);
    into.push(page);
  };
  const addDoc = (id: string, into: SitePage[]): void => {
    const doc = docsById.get(id);
    if (doc !== undefined) add(docPage(doc, locale), into);
  };
  const addCategory = (category: SidebarCategory, into: SitePage[]): void => {
    const { link } = category;
    if (link?.type === 'generated-index') {
      add(
        {
          permalink: link.permalink,
          title: link.title ?? category.label,
          description: link.description ?? '',
          tags: [],
        },
        into
      );
    } else if (link?.type === 'doc') {
      addDoc(link.id, into);
    }
    for (const item of category.items) {
      if (item.type === 'doc') addDoc(item.id, into);
      else if (item.type === 'category') addCategory(item, into);
    }
  };

  for (const sidebar of Object.values(version.sidebars)) {
    for (const item of sidebar) {
      if (item.type === 'doc') {
        addDoc(item.id, topLevelPages());
      } else if (item.type === 'category') {
        const pages: SitePage[] = [];
        addCategory(item, pages);
        const first = pages[0];
        if (first !== undefined) {
          groups.push({ kind: 'category', key: first.permalink, label: item.label, pages });
        }
      }
    }
  }
  for (const doc of docsById.values()) {
    if (!seen.has(doc.permalink)) add(docPage(doc, locale), topLevelPages());
  }
  return groups.filter((group) => group.pages.length > 0);
}

/** What the docs and blog plugins loaded: the content both pages list. */
interface ListedContent {
  readonly docs: DocsContent;
  readonly blog: BlogContent;
}

/**
 * Picks the docs and the blog out of every plugin's content.
 *
 * @param allContent - every plugin's loaded content
 * @returns both plugins' content
 * @throws when either plugin is off: both pages list their pages
 */
function listedContent(allContent: AllContent): ListedContent {
  const docs = allContent[DOCS_PLUGIN]?.['default'] as DocsContent | undefined;
  const blog = allContent[BLOG_PLUGIN]?.['default'] as BlogContent | undefined;
  if (docs === undefined || blog === undefined) {
    throw new Error('site-pages: /sitemap and /feed list the docs and the blog, so both plugins (id "default") must be on.');
  }
  return { docs, blog };
}

/**
 * Collects what both pages draw from the docs and blog plugins' content.
 *
 * @param content - both plugins' content
 * @param blogPermalink - the blog list page's permalink
 * @param locale - the language being built
 * @returns the groups, the blog's list page and the posts, newest first
 */
function collect({ docs, blog }: ListedContent, blogPermalink: string, locale: string): SitePagesData {
  const version = docs.loadedVersions.find((loaded) => loaded.isLast) ?? docs.loadedVersions[0];
  const posts = blog.blogPosts
    .filter((post) => !post.metadata.unlisted)
    .map(({ metadata }) => ({
      permalink: metadata.permalink,
      title: metadata.title,
      description: metadata.description,
      tags: [],
      date: metadata.date.toISOString().slice(0, 10),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
  return {
    groups: version === undefined ? [] : docsGroups(version, locale),
    blog: { permalink: blogPermalink, title: blog.blogTitle, description: blog.blogDescription, tags: [] },
    posts,
  };
}

/**
 * Gives every sitemap URL a lastmod. A page dated by git keeps its own date; a page that lists others takes the newest
 * date of what it lists: `/sitemap` every page, `/feed` and the blog's list pages the posts, and any other page (a
 * category index) the pages under its path.
 *
 * @param items - the sitemap plugin's entries (`lastmod` as `YYYY-MM-DD`)
 * @param blogPath - the blog's route from the site root, with a leading slash
 * @returns the same entries, each with a lastmod
 * @throws naming the URL, when an entry is still undated
 */
export function withLastmod<Item extends { readonly url: string; readonly lastmod?: string | null }>(
  items: readonly Item[],
  blogPath: string
): Item[] {
  const paths = items.map((item) => routeKey(new URL(item.url).pathname));
  const localizedBlog = paths.find((pathname) => pathname.endsWith(blogPath)) ?? blogPath;
  const prefix = localizedBlog.slice(0, -blogPath.length);
  const dated = items.flatMap((item) =>
    item.lastmod ? [{ path: routeKey(new URL(item.url).pathname), lastmod: item.lastmod }] : []
  );
  const newest = (inside: (pathname: string) => boolean): string | undefined =>
    dated
      .filter((entry) => inside(entry.path))
      .reduce<string | undefined>((max, entry) => (max === undefined || entry.lastmod > max ? entry.lastmod : max), undefined);
  const isPost = (pathname: string): boolean => pathname.startsWith(`${localizedBlog}/`);

  return items.map((item) => {
    if (item.lastmod) {
      return localeOf(item.url) === 'en' || item.lastmod >= LOCALE_RELEASE_DAY
        ? item
        : { ...item, lastmod: LOCALE_RELEASE_DAY };
    }
    const pathname = routeKey(new URL(item.url).pathname);
    let lastmod: string | undefined;
    if (pathname === `${prefix}/sitemap`) lastmod = newest(() => true);
    // `/apps` lists the released surfaces; it changes when their proof date does.
    else if (pathname === `${prefix}/apps`) lastmod = APPS_LASTMOD;
    else if (pathname === `${prefix}/feed` || pathname === localizedBlog || isPost(pathname)) lastmod = newest(isPost);
    else lastmod = newest((other) => other.startsWith(`${pathname}/`));
    // Newly added translated files have no git date until their first commit. The first release day is recorded
    // here, and later edits take their own git last-change date like the English source.
    if (localeOf(item.url) !== 'en' && (lastmod === undefined || lastmod < LOCALE_RELEASE_DAY)) {
      lastmod = LOCALE_RELEASE_DAY;
    }
    if (lastmod === undefined) {
      throw new Error(`site-pages: ${item.url} has no lastmod, and no page it lists has one.`);
    }
    return { ...item, lastmod };
  });
}

/**
 * The plugin, set up for this site's blog route.
 *
 * @param options.blogPath - the blog's route from the site root, e.g. `/blog`
 * @returns the plugin module Docusaurus loads
 */
export default function sitePages({ blogPath }: SitePagesOptions): PluginModule {
  return function sitePagesPlugin(context: LoadContext): Plugin {
    const base = context.baseUrl.replace(/\/$/, '');
    let hasPosts = false;
    let siteData: SitePagesData | null = null;
    let topics: FeedTopics = new Map();
    return {
      name: 'site-pages',

      async allContentLoaded({ allContent, actions }) {
        const locale = context.i18n.currentLocale;
        const content = listedContent(allContent);
        const data = collect(content, `${base}${blogPath}`, locale);
        siteData = data;
        hasPosts = data.posts.length > 0;
        topics = feedTopics(content.blog, locale);
        const dataFile = await actions.createData('site-pages.json', JSON.stringify(data));
        // The route registry ships each module path in the client bundle; an absolute path would publish this
        // machine's folders and give every machine different chunk names, so pass it through the @generated alias.
        const site = `@generated/${path.relative(context.generatedFilesDir, dataFile).split(path.sep).join('/')}`;
        actions.addRoute({
          path: `${base}/sitemap`,
          component: '@site/src/components/SitemapPage',
          exact: true,
          modules: { site },
        });
        actions.addRoute({
          path: `${base}/feed`,
          component: '@site/src/components/FeedPage',
          exact: true,
          modules: { site },
        });
      },

      async postBuild({ outDir, siteConfig }) {
        assertNoLocalPaths(outDir, context.siteDir);
        if (siteData === null) throw new Error('site-pages: no loaded docs data for public text files.');
        if (context.i18n.currentLocale !== context.i18n.defaultLocale) {
          await copyLocaleDates(outDir, context.i18n.currentLocale);
          // A blog with posts puts feed links in every page's head: none renamed means the plugin changed its words.
          if (hasPosts && (await localizeFeedLinks(outDir, context.i18n.currentLocale)) === 0) {
            throw new Error('site-pages: no "RSS Feed" link title found to translate; recheck plugins/feed-links.ts.');
          }
        }
        await writeLlmsFull(outDir, base, siteConfig.url, siteData, siteConfig.title);
        const pages = siteData.groups.flatMap((group) => group.pages);
        const pricing = pages.find((page) => routeKey(page.permalink).endsWith('/plans-and-pricing'));
        if (pricing === undefined) throw new Error('site-pages: the pricing guide is missing.');
        await writeFile(path.join(outDir, 'pricing.md'), [
          `# ${pricing.title}`,
          '',
          `> ${pricing.description}`,
          '',
          `- [${pricing.title}](${servedHref(pricing.permalink, siteConfig.url)})`,
          `- [Rent Party](https://rentparty.aoneahsan.com${base}/pricing.md)`,
          '',
        ].join('\n'), 'utf8');
        const { currentLocale: locale } = context.i18n;
        if (locale !== 'en') {
          await writeLlmsIndex({ outDir, base, blogPath, siteUrl: siteConfig.url, data: siteData, words: context.codeTranslations });
        }
        // With no post the blog writes no feed, so there is nothing to finish.
        if (hasPosts) await finishFeeds({ outDir, base, blogPath, siteUrl: siteConfig.url, locale, topics });
      },
    };
  };
}
