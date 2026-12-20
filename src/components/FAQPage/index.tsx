import type { ReactNode } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import { servedHref } from '@site/plugins/served-href';

/**
 * A Q&A page's FAQPage data (D-288); nothing here is visible. `plugins/faq-page.ts` places this component on every
 * docs page whose second-level headings are mostly questions, with the questions and answers that page shows in its own
 * language. The address is the page's own, in the slashed form the site serves.
 *
 * The data stands in the page, near its end, not in its head. It repeats every answer, up to 25 KB in Hindi, and a
 * crawler that reads only a page's first 50 KB would meet it before the page's own heading (SEO-14). It goes in as HTML
 * because the build respaces it, and React holds text it wrote as children to the letter.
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
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
