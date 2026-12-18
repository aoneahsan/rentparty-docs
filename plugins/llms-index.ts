/**
 * A translation's `llms.txt`: every page of that language by its own title and description, in the sidebar's order, then
 * what's new, the pages that list everything and the files machines read. The English one is written by hand
 * (`static/llms.txt`); `./seo-contract.mts` holds each language's file to that language's sitemap (SA-RENTPARTY-013).
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { CodeTranslations } from '@docusaurus/types';
import { routeKey, servedHref } from './served-href';
import type { SitePagesData } from './site-pages';

/** One line of the file: a link by its name, and what is behind it. */
interface Entry {
  readonly title: string;
  readonly path: string;
  readonly about: string;
}

/**
 * Writes one translation's `llms.txt`. The feed, the sitemap and their files are named by the words `/feed` and
 * `/sitemap` already show for them, so the language needs no words of its own here.
 *
 * @param params.outDir - that language's build folder
 * @param params.base - its path from the site root, with no slash at the end (`/fr`)
 * @param params.blogPath - the blog's route inside it, with a leading slash
 * @param params.siteUrl - the site's origin
 * @param params.data - the language's pages and posts
 * @param params.words - the language's component words, by id (`code.json`)
 * @throws naming the id, when the language has no word for a page or a file listed here
 */
export async function writeLlmsIndex({
  outDir,
  base,
  blogPath,
  siteUrl,
  data,
  words,
}: {
  readonly outDir: string;
  readonly base: string;
  readonly blogPath: string;
  readonly siteUrl: string;
  readonly data: SitePagesData;
  readonly words: CodeTranslations;
}): Promise<void> {
  const word = (id: string): string => {
    const found = words[id];
    if (found === undefined) throw new Error(`llms-index: code.json has no "${id}".`);
    return found;
  };
  const page = (name: string): Entry => ({
    title: word(`docs.${name}.title`),
    path: `${base}/${name}`,
    about: word(`docs.${name}.meta.description`),
  });
  const file = (name: string, address: string): Entry => ({
    title: word(`docs.sitemap.file.${name}.label`),
    path: `${base}${address}`,
    about: word(`docs.sitemap.file.${name}.hint`),
  });
  const section = (heading: string, entries: readonly Entry[]): string[] => [
    `## ${heading}`,
    '',
    ...entries.map((entry) => `- [${entry.title}](${servedHref(entry.path, siteUrl)}): ${entry.about}`),
    '',
  ];
  const listed = ({ title, permalink, description }: SitePagesData['blog']): Entry => ({
    title,
    path: permalink,
    about: description,
  });
  const intro = data.groups.flatMap((group) => group.pages).find(({ permalink }) => routeKey(permalink) === (base || '/'));
  await writeFile(
    path.join(outDir, 'llms.txt'),
    [
      '# Rent Party',
      '',
      ...(intro === undefined ? [] : [`> ${intro.description}`, '']),
      ...data.groups.flatMap((group) =>
        section(group.kind === 'category' ? group.label : 'Rent Party', group.pages.map(listed))
      ),
      ...section(data.blog.title, [
        listed(data.blog),
        ...data.posts.map(listed),
        page('feed'),
        // With no post the blog writes no feed.
        ...(data.posts.length === 0
          ? []
          : [file('feed_xml', '/feed.xml'), file('rss', `${blogPath}/rss.xml`), file('atom', `${blogPath}/atom.xml`)]),
        page('sitemap'),
        file('sitemap_xml', '/sitemap.xml'),
      ]),
      '## llms-full.txt',
      '',
      `- [llms-full.txt](${siteUrl}${base}/llms-full.txt)`,
      '',
    ].join('\n'),
    'utf8'
  );
}
