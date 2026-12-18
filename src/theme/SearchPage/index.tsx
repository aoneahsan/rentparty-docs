/**
 * Wraps @easyops-cn/docusaurus-search-local's SearchPage for two changes. Its own noindex is written as
 * `<meta property="robots">`, which search engines do not read as a robots rule, so `/search` was indexable: this adds the
 * `name="robots"` form beside it (search audit 2026-10-28, SA-RENTPARTY-001). The page stays out of the sitemap and is never
 * Disallowed in robots.txt, so crawlers can read the noindex. And its field's `aria-label` is a fixed English "Search", as
 * the navbar's was (src/theme/SearchBar): it gets the same translated words. Recheck both on every upgrade of the plugin.
 */
import React, {useEffect, type ReactNode} from 'react';
import Head from '@docusaurus/Head';
import {translate} from '@docusaurus/Translate';
import SearchPage from '@theme-original/SearchPage';
import type SearchPageType from '@theme/SearchPage';
import type {WrapperProps} from '@docusaurus/types';

type Props = WrapperProps<typeof SearchPageType>;

export default function SearchPageWrapper(props: Props): ReactNode {
  const label = translate({
    id: 'theme.SearchBar.label',
    message: 'Search',
    description: 'The ARIA label and placeholder for search button',
  });
  useEffect(() => {
    document.querySelector('input[type="search"][name="q"]')?.setAttribute('aria-label', label);
  }, [label]);
  return (
    <>
      <Head>
        <meta name="robots" content="noindex, follow" />
      </Head>
      <SearchPage {...props} />
    </>
  );
}
