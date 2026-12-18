import type { ComponentProps } from 'react';
import MDXComponents from '@theme-original/MDXComponents';
import FAQPage from '@site/src/components/FAQPage';

/**
 * The theme's Markdown components, plus the FAQPage data `plugins/faq-page.ts` places on every Q&A page (D-288).
 *
 * A table names its roles: on a phone `src/css/reading.css` lays its rows out as a grid, and a browser that takes a
 * table's display for its meaning would drop the rows and columns a screen reader moves through.
 */
export default {
  ...MDXComponents,
  FAQPage,
  table: (props: ComponentProps<'table'>) => <table role="table" {...props} />,
  thead: (props: ComponentProps<'thead'>) => <thead role="rowgroup" {...props} />,
  tbody: (props: ComponentProps<'tbody'>) => <tbody role="rowgroup" {...props} />,
  tr: (props: ComponentProps<'tr'>) => <tr role="row" {...props} />,
  th: (props: ComponentProps<'th'>) => <th role="columnheader" {...props} />,
  td: (props: ComponentProps<'td'>) => <td role="cell" {...props} />,
};
