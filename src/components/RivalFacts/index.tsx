import React, { type ReactNode } from 'react';
import Translate, { translate } from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import facts from '@site/src/data/compare-facts.json';
import { INTL_TAGS } from '@site/src/data/intl-tags';
import styles from './styles.module.css';

/**
 * The dated fact table on a "Moving to Rent Party" page. Its data is `src/data/compare-facts.json`, a copy of the game
 * repository's competitor file without its internal evidence; the game's contract test holds the two equal. Every link
 * to another product is `nofollow`: it is there so a reader can check us.
 *
 * Words come from `i18n/<locale>/code.json`, where the game's own translations of the same facts and headings sit under
 * `docs.compare.*` (the game's compare contract test holds them equal), so a page reads as the game's page does.
 */

type Row = { readonly status: string; readonly source?: string };
type Price = {
  readonly plan: string;
  readonly amount: number | null;
  readonly period: string;
  readonly note: string;
  readonly source: string;
  readonly checkedOn: string;
};
type Rival = {
  readonly slug: string;
  readonly name: string;
  readonly officialUrl: string;
  readonly lastChecked: string;
  readonly prices: readonly Price[];
  readonly features: Readonly<Record<string, Row>>;
};

const RIVALS = facts.competitors as unknown as readonly Rival[];
const OURS = facts.ours as Readonly<Record<string, Row>>;
const GAME = 'https://playrentparty.com';

/** A fact in the page's language; English, the data file's own words, when a language has none. */
function factWord(id: string, english: string): string {
  return translate({ id: `docs.compare.data.${id}`, message: english });
}

/** A rival's silence is never printed as a no. */
function call(status: string): string {
  switch (status) {
    case 'yes':
      return translate({ id: 'docs.compare.call.yes', message: 'Yes' });
    case 'partial':
      return translate({ id: 'docs.compare.call.partial', message: 'Partly' });
    case 'not-stated':
      return translate({
        id: 'docs.compare.call.not_stated',
        message: 'Not stated on the pages we checked',
      });
    default:
      return translate({ id: 'docs.compare.call.no', message: 'No' });
  }
}

/** The page's `Intl` tag: the game's conventions for its language, digits 0-9. */
function useIntlTag(): string {
  const { i18n } = useDocusaurusContext();
  return INTL_TAGS[i18n.currentLocale] ?? 'en-US-u-nu-latn';
}

/** The game's address for a page in the reader's language. */
function useGamePage(path: string): string {
  const { i18n } = useDocusaurusContext();
  return i18n.currentLocale === i18n.defaultLocale
    ? `${GAME}${path}`
    : `${GAME}/${i18n.currentLocale}${path}`;
}

/** A day as the page prints it. */
function printed(tag: string, day: string): string {
  return new Intl.DateTimeFormat(tag, { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(`${day}T00:00:00Z`)
  );
}

/** A price as their page states it. */
function amount(tag: string, { amount: value, period }: Price): string {
  if (value === null)
    return translate({ id: 'docs.compare.price.none', message: 'No price shown' });
  const money = new Intl.NumberFormat(tag, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value);
  if (period === 'month') {
    return translate(
      { id: 'docs.compare.price.month', message: '{amount} a month' },
      { amount: money }
    );
  }
  if (period === 'year') {
    return translate(
      { id: 'docs.compare.price.year', message: '{amount} a year' },
      { amount: money }
    );
  }
  return money;
}

/**
 * A link out to another product: a new tab, no opener or referrer, and never followed. `alone` marks one that has a
 * table cell to itself, so a finger gets a full target (src/css/touch.css).
 */
function Out({ href, alone = false, children }: { href: string; alone?: boolean; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className={alone ? 'rp-reach' : undefined}>
      {children}
    </a>
  );
}

/**
 * The day the hub's facts were last read, in the page's language: the data file's own `lastChecked`, the oldest
 * rival's check. The "Other games" page prints it here rather than typing it, so a refresh cannot leave it behind.
 */
export function HubChecked(): ReactNode {
  const tag = useIntlTag();
  return <time dateTime={facts.lastChecked}>{printed(tag, facts.lastChecked)}</time>;
}

/**
 * The prices and the rows for one rival, with their sources and the day they were read. `hideNotStated` drops the
 * side-by-side rows their pages did not state; the guide then says once which those were.
 */
export default function RivalFacts({
  slug,
  hideNotStated = false,
}: {
  slug: string;
  hideNotStated?: boolean;
}): ReactNode {
  const tag = useIntlTag();
  const pricing = useGamePage('/pricing');
  const rival = RIVALS.find((candidate) => candidate.slug === slug);
  if (rival === undefined) throw new Error(`No rival named ${slug} in compare-facts.json.`);
  const { name } = rival;
  return (
    <div className={styles.facts}>
      <p>
        <Translate
          id="docs.compare.intro"
          values={{
            date: <time dateTime={rival.lastChecked}>{printed(tag, rival.lastChecked)}</time>,
            link: (
              <Out href={rival.officialUrl}>
                <Translate id="docs.compare.check" values={{ name }}>
                  {'Check {name} yourself'}
                </Translate>
              </Out>
            ),
          }}
        >
          {
            'Last checked {date}. {link}. If their page says something different now, believe their page.'
          }
        </Translate>
      </p>
      <h3 id="their-prices">
        <Translate id="docs.compare.prices" values={{ name }}>
          {'{name}’s prices'}
        </Translate>
      </h3>
      <div className={styles.scroll}>
        <table role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">
                <Translate id="docs.compare.col.plan">Plan</Translate>
              </th>
              <th scope="col" role="columnheader">
                <Translate id="docs.compare.col.price">Price</Translate>
              </th>
              <th scope="col" role="columnheader">
                <Translate id="docs.compare.col.note">Their note</Translate>
              </th>
              <th scope="col" role="columnheader">
                <Translate id="docs.compare.col.read">Read on</Translate>
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {rival.prices.map((price) => (
              <tr role="row" key={price.plan}>
                <th scope="row" role="rowheader">{price.plan}</th>
                <td role="cell">{amount(tag, price)}</td>
                <td role="cell">{factWord(`${slug}.note.${price.plan}`, price.note)}</td>
                <td role="cell">
                  <Out href={price.source} alone>{printed(tag, price.checkedOn)}</Out>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <Translate
          id="docs.compare.ours"
          values={{
            pricing: (
              <a href={pricing} target="_blank" rel="noopener">
                <Translate id="docs.compare.ours.link">Pricing page</Translate>
              </a>
            ),
          }}
        >
          {'Our own prices and limits are on the {pricing}, with the date they were set.'}
        </Translate>
      </p>
      <h3 id="side-by-side">
        <Translate id="docs.compare.rows.title">Side by side</Translate>
      </h3>
      <div className={styles.scroll}>
        <table role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">
                <Translate id="docs.compare.rows.at_the_table">At the table</Translate>
              </th>
              <th scope="col" role="columnheader">Rent Party</th>
              <th scope="col" role="columnheader">{name}</th>
              <th scope="col" role="columnheader">
                <Translate id="docs.compare.rows.where">Where we read it</Translate>
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {facts.features.map(({ key, label }) => {
              const theirs = rival.features[key] ?? { status: 'not-stated' };
              if (hideNotStated && theirs.status === 'not-stated') return null;
              return (
                <tr role="row" key={key}>
                  <th scope="row" role="rowheader">{factWord(`feature.${key}`, label)}</th>
                  <td role="cell">{call(OURS[key]?.status ?? 'no')}</td>
                  <td role="cell">{call(theirs.status)}</td>
                  <td role="cell">
                    {theirs.source === undefined ? null : (
                      <Out href={theirs.source} alone>
                        <Translate id="docs.compare.rows.their_page">Their page</Translate>
                      </Out>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
