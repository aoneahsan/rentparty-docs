import MDXComponents from '@theme-original/MDXComponents';
import FAQPage from '@site/src/components/FAQPage';

/** The theme's Markdown components, plus the FAQPage data `plugins/faq-page.ts` places on every Q&A page (D-288). */
export default {
  ...MDXComponents,
  FAQPage,
};
