import type { ReactNode } from 'react';
import Translate, { translate } from '@docusaurus/Translate';
import Heading from '@theme/Heading';
import { CURRENT_SURFACE, PLATFORMS, type Platform } from '@site/src/data/platforms';
import styles from './styles.module.css';

/**
 * A card's words in the page's language. The English sits with the links in `src/data/platforms.ts`, so the id is built
 * from the surface and each language's `code.json` carries `rentparty.apps.<surface>.<field>`; a store's own name, such
 * as Google Play, needs no entry. `plugins/locale-proof.ts` fails a release build that misses one or leaves it in
 * English.
 */
function words(platform: Platform, field: 'name' | 'title' | 'text' | 'cta'): string {
  return translate({ id: `rentparty.apps.${platform.id}.${field}`, message: platform[field] });
}

/** The `/apps` cards: every released surface, from `src/data/platforms.ts`. Each other surface opens in a new tab. */
export default function AppsList(): ReactNode {
  return (
    <div className={styles.grid}>
      {PLATFORMS.map((platform) => {
        const current = platform.id === CURRENT_SURFACE;
        return (
          <article key={platform.id} className={styles.card}>
            <span className={styles.kicker}>{words(platform, 'name')}</span>
            <Heading as="h2" className={styles.title}>{words(platform, 'title')}</Heading>
            <p>{words(platform, 'text')}</p>
            {current
              ? <span className={styles.here}><Translate id="rentparty.apps.here">You’re reading it</Translate></span>
              : (
                <a className={platform.primary ? 'button button--primary' : 'button button--secondary'} href={platform.href} target="_blank" rel="noopener">
                  {words(platform, 'cta')}
                  <span className="sr-only">{' '}<Translate id="rentparty.new_tab">(opens in a new tab)</Translate></span>
                </a>
              )}
          </article>
        );
      })}
    </div>
  );
}
