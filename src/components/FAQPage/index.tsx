import type { ReactNode } from 'react';
import Head from '@docusaurus/Head';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import { servedHref } from '@site/plugins/served-href';

/**
 * A Q&A page's FAQPage data (D-288), written into the page's head; nothing here is visible. `plugins/faq-page.ts`
 * places this component on every docs page whose second-level headings are mostly questions, with the questions and
 * answers that page shows in its own language. The address is the page's own, in the slashed form the site serves.
 *
 * @param props.questions - the page's schema.org `Question` items, as JSON
 */
export default function FAQPage({ questions }: { questions: string }): ReactNode {
  const { siteConfig, i18n } = useDocusaurusContext();
  const { metadata } = useDoc();
  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    url: servedHref(metadata.permalink, siteConfig.url),
    inLanguage: i18n.currentLocale,
    mainEntity: JSON.parse(questions) as unknown,
  };
  return (
    <Head>
      <script type="application/ld+json">{JSON.stringify(data).replace(/</g, '\\u003c')}</script>
    </Head>
  );
}
