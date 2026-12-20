import React, { useEffect, useState, type FocusEvent, type ReactNode } from 'react';
import Link from '@docusaurus/Link';
import Translate, { translate } from '@docusaurus/Translate';
import { useQueryString } from '@docusaurus/theme-common';
import cards from '@site/src/data/ecosystem-cards.json';
import styles from './styles.module.css';

/**
 * Words come from `i18n/<locale>/code.json` under `rentparty.ecosystem.*`: the band's own words are the game's
 * (`ecosystem.*` in its catalogues), and each product's line is the lead of that product's page on this site, so a card
 * and the page behind its Details button say the same thing. `plugins/locale-proof.ts` fails a release build that
 * misses one of them or leaves it in English.
 */

type Product = (typeof cards)[number];

/** The owner's main products, in his order: the band shows these, and the directory shows every product. */
const mains = cards.filter((product) => product.main === true);
type View = 'grid' | 'list' | 'table';

/** The kind of product on a card. */
function categoryLabel(category: string): string {
  switch (category) {
    case 'web-app':
      return translate({ id: 'rentparty.ecosystem.category.web_app', message: 'Web app' });
    case 'mobile-app':
      return translate({ id: 'rentparty.ecosystem.category.mobile_app', message: 'Mobile app' });
    case 'package':
      return translate({ id: 'rentparty.ecosystem.category.package', message: 'Package' });
    case 'wordpress-plugin-saas':
      return translate({ id: 'rentparty.ecosystem.category.wordpress_plugin_saas', message: 'WordPress plugin' });
    case 'desktop-app-cli':
      return translate({ id: 'rentparty.ecosystem.category.desktop_app_cli', message: 'Desktop app' });
    case 'saas-package':
      return translate({ id: 'rentparty.ecosystem.category.saas_package', message: 'Software package' });
    case 'browser-extension':
      return translate({ id: 'rentparty.ecosystem.category.browser_extension', message: 'Browser extension' });
    case 'developer':
      return translate({ id: 'rentparty.ecosystem.category.developer', message: 'Developer' });
    default:
      return category;
  }
}

/** A product's line, seen from the Rent Party table. The roster holds the English, so the id is built from the card. */
function productLine(product: Product): string {
  return translate({ id: `rentparty.ecosystem.products.${product.id}`, message: product.angle });
}

/**
 * "Visit {Product}": the name keeps its own direction inside an Arabic or Urdu label. One span holds the words, because
 * the card's button is a flex box and would make the name its own item, dropping the space beside it. Nobody visits a
 * person, so the developer's link names his site (`visitName`).
 */
function VisitLabel({ product }: { product: Product }): ReactNode {
  return (
    <span>
      <Translate id="rentparty.ecosystem.visit" values={{ name: <bdi>{product.visitName ?? product.name}</bdi> }}>
        {'Visit {name}'}
      </Translate>
    </span>
  );
}

/** Spoken after a link that opens a new tab (WCAG G201). */
function NewTab(): ReactNode {
  return (
    <span className="sr-only">
      {' '}
      <Translate id="rentparty.new_tab">(opens in a new tab)</Translate>
    </span>
  );
}

function DetailsLabel(): ReactNode {
  return <Translate id="rentparty.ecosystem.details">Details</Translate>;
}

/** One product's real mark, Rent Party angle and two followed ways forward. */
function ProductCard({ product, first = false }: { product: Product; first?: boolean }): ReactNode {
  return (
    <article className={styles.card}>
      <img src={product.logo} width={56} height={56} alt="" loading={first ? 'eager' : 'lazy'} className={styles.mark} />
      <span className={styles.category}>{categoryLabel(product.category)}</span>
      <h3>{product.name}</h3>
      <p>{productLine(product)}</p>
      <div className={styles.actions}>
        <a href={product.liveUrl} target="_blank" rel="noopener" className="button button--primary"><VisitLabel product={product} /><NewTab /></a>
        <Link to={`/ecosystem/${product.id}`} className="button button--secondary"><DetailsLabel /></Link>
      </div>
    </article>
  );
}

/** The docs index keeps the three arrangements in the address, including Back and Forward. */
export default function EcosystemDirectory(): ReactNode {
  const [raw, setView] = useQueryString('view');
  const view: View = raw === 'list' || raw === 'table' ? raw : 'grid';
  const choices: readonly { view: View; label: string }[] = [
    { view: 'grid', label: translate({ id: 'rentparty.ecosystem.view.grid', message: 'Grid' }) },
    { view: 'list', label: translate({ id: 'rentparty.ecosystem.view.list', message: 'List' }) },
    { view: 'table', label: translate({ id: 'rentparty.ecosystem.view.table', message: 'Table' }) },
  ];
  return (
    <section aria-label={translate({ id: 'rentparty.ecosystem.title', message: 'More from Zaions' })}>
      <div className={styles.controls} role="group" aria-label={translate({ id: 'rentparty.ecosystem.view_label', message: 'Choose how to view the products' })}>
        {choices.map((choice) => (
          <button key={choice.view} type="button" aria-pressed={view === choice.view} onClick={() => setView(choice.view === 'grid' ? '' : choice.view)}>
            {choice.label}
          </button>
        ))}
      </div>
      {view === 'table' ? (
        <div className={styles.tableWrap}>
          <table role="table" className={styles.table}>
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader"><Translate id="rentparty.ecosystem.table.product">Product</Translate></th>
                <th scope="col" role="columnheader"><Translate id="rentparty.ecosystem.table.angle">Why take a look</Translate></th>
                <th scope="col" role="columnheader"><Translate id="rentparty.ecosystem.table.open">Open</Translate></th>
              </tr>
            </thead>
            <tbody role="rowgroup">{cards.map((product) => (
              <tr role="row" key={product.id}>
                <th scope="row" role="rowheader">{product.name}</th>
                <td role="cell">{productLine(product)}</td>
                <td role="cell">
                  <div className={styles.tableActions}>
                    <a href={product.liveUrl} target="_blank" rel="noopener" className="rp-reach"><VisitLabel product={product} /><NewTab /></a>
                    <Link to={`/ecosystem/${product.id}`} className="rp-reach"><DetailsLabel /></Link>
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <div className={view === 'grid' ? styles.grid : styles.list}>
          {cards.map((product, index) => <ProductCard key={product.id} product={product} first={index === 0} />)}
        </div>
      )}
    </section>
  );
}

/**
 * The cards each page file carries in the band, every one a name, a line and two followed links a reader without scripts
 * gets as they are (projects-finalization-record#2 (B) asks for 8 to 12); three sit in view and the rest scroll in the row.
 */
const SERVED_CARDS = 10;

/** One carousel of the owner's main products before the Docusaurus footer, on every public docs page. */
export function EcosystemShowcase(): ReactNode {
  const [first, setFirst] = useState(0);
  const [paused, setPaused] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const visibility = () => setHidden(document.hidden);
    const preference = () => setReduced(motion.matches);
    motion.addEventListener('change', preference);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      motion.removeEventListener('change', preference);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  useEffect(() => {
    if (paused || engaged || hidden || reduced) return undefined;
    const timer = window.setTimeout(() => setFirst((current) => (current + 1) % mains.length), 10_000);
    return () => window.clearTimeout(timer);
  }, [engaged, first, hidden, paused, reduced]);
  const visible = Array.from({ length: Math.min(SERVED_CARDS, mains.length) }, (_, offset) => mains[(first + offset) % mains.length]).filter((product): product is Product => product !== undefined);
  const onBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setEngaged(false);
  };
  const title = translate({ id: 'rentparty.ecosystem.title', message: 'More from Zaions' });
  return (
    <section className={styles.showcase} aria-labelledby="docs-ecosystem-heading" onMouseEnter={() => setEngaged(true)} onMouseLeave={() => setEngaged(false)} onFocusCapture={() => setEngaged(true)} onBlurCapture={onBlur}>
      <div className="container">
        <div className={styles.showcaseHead}>
          <div>
            <p className={styles.kicker}><Translate id="rentparty.ecosystem.kicker">The table gets bigger</Translate></p>
            <h2 id="docs-ecosystem-heading">{title}</h2>
          </div>
          <Link to="/ecosystem" className="rp-reach"><Translate id="rentparty.ecosystem.all">See all products from Zaions</Translate></Link>
        </div>
        <div className={styles.stage}>{visible.map((product, offset) => <ProductCard key={product.id} product={product} first={offset === 0} />)}</div>
        <div className={styles.controls} role="group" aria-label={title}>
          <button type="button" onClick={() => setFirst((current) => (current - 1 + mains.length) % mains.length)}>
            <Translate id="rentparty.ecosystem.controls.previous">Previous products</Translate>
          </button>
          <button type="button" onClick={() => setPaused((current) => !current)}>
            {paused
              ? translate({ id: 'rentparty.ecosystem.controls.play', message: 'Play slides' })
              : translate({ id: 'rentparty.ecosystem.controls.pause', message: 'Pause slides' })}
          </button>
          <button type="button" onClick={() => setFirst((current) => (current + 1) % mains.length)}>
            <Translate id="rentparty.ecosystem.controls.next">Next products</Translate>
          </button>
          <span className={styles.count} aria-live="polite">
            {translate({ id: 'rentparty.ecosystem.controls.count', message: '{current} of {total}' }, { current: first + 1, total: mains.length })}
          </span>
        </div>
      </div>
    </section>
  );
}
