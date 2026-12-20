import { translate } from '@docusaurus/Translate';

/**
 * The feed page's words: section D of the approved search-discovery words, keyed as there. Each goes through
 * Docusaurus's `translate`, so a second locale needs a translation file and no edit here. "Published
 * {published_date}" lives in the page itself, because its date is a `<time>` element. The sitemap page reads the title
 * and meta description for the feed's own card.
 *
 * @returns the page's words
 */
export function feedWords() {
  return {
    title: translate({ id: 'docs.feed.title', message: 'New posts and the RSS feed' }),
    metaDescription: translate({
      id: 'docs.feed.meta.description',
      message:
        'What’s new in the Rent Party docs, newest first. Copy the RSS or Atom link into your feed-reader app, and each new post shows up there when it’s published.',
    }),
    intro: translate({ id: 'docs.feed.intro', message: 'Every post in the Rent Party docs, newest first.' }),
    rssHeading: translate({ id: 'docs.feed.rss.heading', message: 'Follow by RSS' }),
    rssBody: translate({
      id: 'docs.feed.rss.body',
      message:
        'RSS is a plain list of new posts that feed-reader apps check for you. Copy the link below into yours, and new posts show up there on their own.',
    }),
    rssLinkLabel: translate({ id: 'docs.feed.rss.link_label', message: 'RSS link' }),
    copy: translate({ id: 'docs.feed.copy', message: 'Copy link' }),
    copied: translate({ id: 'docs.feed.copied', message: 'Copied' }),
    copyFailed: translate({
      id: 'docs.feed.copy_failed',
      message: 'Couldn’t copy. Select the link and copy it yourself.',
    }),
    atomLabel: translate({ id: 'docs.feed.atom.label', message: 'Atom feed' }),
    atomHint: translate({ id: 'docs.feed.atom.hint', message: 'The same posts in Atom.' }),
    read: translate({ id: 'docs.feed.item.read', message: 'Read the post' }),
    emptyTitle: translate({ id: 'docs.feed.empty.title', message: 'No posts yet' }),
    emptyBody: translate({
      id: 'docs.feed.empty.body',
      message: 'The first one shows up here, and in your feed reader, when it’s published.',
    }),
  };
}
