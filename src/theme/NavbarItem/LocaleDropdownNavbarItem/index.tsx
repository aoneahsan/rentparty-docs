import React, { type ReactNode } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { useAlternatePageUtils } from '@docusaurus/theme-common/internal';
import { translate } from '@docusaurus/Translate';
import { mergeSearchStrings, useHistorySelector } from '@docusaurus/theme-common';
import DropdownNavbarItem from '@theme/NavbarItem/DropdownNavbarItem';
import type { Props as StockProps } from '@theme/NavbarItem/LocaleDropdownNavbarItem';
import type { LinkLikeNavbarItemProps } from '@theme/NavbarItem';

/**
 * Where the control sits (A-030, D-265): the navbar's globe, or the named button on the footer's last line. The list
 * is built here from the site's locales, so a caller passes no `items`.
 */
export type Props = Omit<StockProps, 'items'> & {
  items?: StockProps['items'];
  variant?: 'navbar' | 'footer';
};

/** The game's own drawings (the app's icon set: a 24 grid, 2 px round strokes), so the docs draw the app's globe. */
function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg
      className="rp-glyph"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function Globe() {
  return (
    <Glyph>
      <circle cx={12} cy={12} r={9} />
      <path d="M3 12h18" />
      <path d="M12 3c2.5 2.4 3.8 5.5 3.8 9s-1.3 6.6-3.8 9c-2.5-2.4-3.8-5.5-3.8-9s1.3-6.6 3.8-9Z" />
    </Glyph>
  );
}

function Chevron() {
  return (
    <Glyph>
      <path d="M6 9l6 6 6-6" />
    </Glyph>
  );
}

/** The same page in another locale, keeping the query and the hash (Docusaurus's own locale dropdown logic). */
function useLocaleLinks() {
  const {
    siteConfig,
    i18n: { localeConfigs },
  } = useDocusaurusContext();
  const alternatePageUtils = useAlternatePageUtils();
  const search = useHistorySelector((history) => history.location.search);
  const hash = useHistorySelector((history) => history.location.hash);
  const config = (locale: string) => {
    const found = localeConfigs[locale];
    if (!found) throw new Error(`No locale config for locale=${locale}`);
    return found;
  };
  return {
    url(locale: string, queryString: string | undefined): string {
      const sameDomain = config(locale).url === siteConfig.url;
      const base = sameDomain
        ? `pathname://${alternatePageUtils.createUrl({ locale, fullyQualified: false })}`
        : alternatePageUtils.createUrl({ locale, fullyQualified: true });
      return `${base}${mergeSearchStrings([search, queryString], 'append')}${hash}`;
    },
    label: (locale: string): string => config(locale).label,
    lang: (locale: string): string => config(locale).htmlLang,
  };
}

/**
 * The language control (A-030, D-265, the owner 2026-12-05): a globe in the navbar at every width and a named button
 * first on the footer's last line. Both open the same list of the ten languages, each in its own script, the one in
 * use marked; choosing one opens this page in that language. In the phone menu it stays Docusaurus's "Languages" list.
 */
export default function LocaleDropdownNavbarItem({
  mobile,
  dropdownItemsBefore,
  dropdownItemsAfter,
  queryString,
  variant = 'navbar',
  className,
  items: _configItems,
  ...props
}: Props): ReactNode {
  const links = useLocaleLinks();
  const {
    i18n: { currentLocale, locales },
  } = useDocusaurusContext();
  const title = translate({
    id: 'rentparty.language.title',
    message: 'Language',
    description: 'The name of the language control: the navbar globe and the footer button',
  });
  // Each name in its own script and direction, on a span, so an Arabic or Urdu name keeps the row's start edge.
  const localeItems: LinkLikeNavbarItemProps[] = locales.map((locale) => ({
    label: <span dir="auto">{links.label(locale)}</span>,
    lang: links.lang(locale),
    'aria-current': locale === currentLocale ? 'true' : undefined,
    to: links.url(locale, queryString),
    target: '_self',
    autoAddBaseUrl: false,
    className:
      locale === currentLocale ? (mobile ? 'menu__link--active' : 'dropdown__link--active') : '',
  }));
  const items = [...dropdownItemsBefore, ...localeItems, ...dropdownItemsAfter];
  if (mobile) {
    const heading = translate({
      message: 'Languages',
      id: 'theme.navbar.mobileLanguageDropdown.label',
      description: 'The label for the mobile language switcher dropdown',
    });
    return (
      <DropdownNavbarItem
        {...props}
        mobile
        className={className}
        label={
          <>
            <Globe />
            {heading}
          </>
        }
        items={items}
      />
    );
  }
  const label =
    variant === 'footer' ? (
      <>
        <Globe />
        <span className="sr-only">{title}</span>
        <span lang={links.lang(currentLocale)} dir="auto">
          {links.label(currentLocale)}
        </span>
        <Chevron />
      </>
    ) : (
      <>
        <Globe />
        <span className="sr-only">{title}</span>
      </>
    );
  return (
    <DropdownNavbarItem
      {...props}
      mobile={false}
      className={['rp-language', variant === 'footer' ? 'rp-language--footer' : '', className ?? '']
        .filter(Boolean)
        .join(' ')}
      label={label}
      items={items}
    />
  );
}
