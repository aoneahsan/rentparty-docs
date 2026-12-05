/**
 * Wraps @easyops-cn/docusaurus-search-local's SearchBar for one change: the field's `aria-label` is a fixed English
 * "Search" (0.55.3, the latest release on 2026-12-05), so a screen reader read English in all nine other languages while
 * the placeholder beside it was translated. This gives the field the placeholder's own translated words. Recheck on
 * every upgrade of the search plugin, and delete this file once the plugin translates its `aria-label`.
 */
import React, { useEffect, useRef, type ReactNode } from 'react';
import { translate } from '@docusaurus/Translate';
import SearchBar from '@theme-original/SearchBar';
import type SearchBarType from '@theme/SearchBar';
import type { WrapperProps } from '@docusaurus/types';

type Props = WrapperProps<typeof SearchBarType>;

export default function SearchBarWrapper(props: Props): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  const label = translate({
    id: 'theme.SearchBar.label',
    message: 'Search',
    description: 'The ARIA label and placeholder for search button',
  });
  useEffect(() => {
    box.current?.querySelector('input.navbar__search-input')?.setAttribute('aria-label', label);
  }, [label]);
  return (
    <div ref={box} className="rp-search">
      <SearchBar {...props} />
    </div>
  );
}
