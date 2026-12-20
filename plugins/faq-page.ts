/**
 * The FAQPage data of every Q&A page (D-288). A docs page whose second-level headings are mostly questions gets one
 * schema.org FAQPage, built while the page compiles from what its reader sees: each question heading, and the answer
 * under it up to the next heading of that level. The words are the page's own, in the page's language, so the data
 * never says what the page doesn't, and a page nobody marks by hand still gets it. The More from Zaions pages
 * (`topics: [ecosystem]`) are left out: they advertise the owner's other products, and Google's FAQ guidelines bar
 * FAQPage for advertising.
 *
 * `src/components/FAQPage` writes the data into the page, through `src/theme/MDXComponents`; `plugins/seo-contract.mts`
 * holds every built page to its own headings.
 */

/** The parts of a Markdown syntax-tree node this plugin reads. */
export interface MarkdownNode {
  type: string;
  depth?: number;
  value?: string;
  alt?: string | null;
  name?: string | null;
  children?: MarkdownNode[];
  attributes?: { type: string; name?: string; value?: unknown }[];
}

/** The page being compiled, as far as this plugin reads it: Docusaurus puts its front matter on `data`. */
export interface PageFile {
  data?: { frontMatter?: { topics?: unknown } };
}

/** One question and its answer, in schema.org's words. */
export interface FaqEntry {
  '@type': 'Question';
  name: string;
  acceptedAnswer: { '@type': 'Answer'; text: string };
}

/** A heading that asks: it ends in a question mark, Latin, full-width (Chinese, Japanese) or Arabic (Arabic, Urdu). */
export const QUESTION = /[?？؟]$/u;

/** What a reader never sees as text: raw HTML, imports, expressions and link definitions. */
const UNSEEN = new Set([
  'html',
  'mdxjsEsm',
  'mdxFlowExpression',
  'mdxTextExpression',
  'definition',
  'footnoteDefinition',
  'thematicBreak',
]);

/** Text that runs inside a line, as opposed to the blocks a page is built from. */
const INLINE = new Set([
  'text',
  'emphasis',
  'strong',
  'delete',
  'link',
  'linkReference',
  'inlineCode',
  'break',
  'image',
  'imageReference',
  'mdxJsxTextElement',
  'footnoteReference',
  'textDirective',
]);

/**
 * One line of text with its runs of spaces and line breaks closed up. Only those: the narrow space French sets before
 * a question mark stays, as the reader sees it.
 */
export const oneLine = (text: string): string => text.replace(/[ \t\r\n]+/g, ' ').trim();

/** The text of an inline node and everything inside it. */
function inlineText(node: MarkdownNode): string {
  if (UNSEEN.has(node.type)) return '';
  if (node.type === 'text' || node.type === 'inlineCode') return node.value ?? '';
  if (node.type === 'break') return ' ';
  if (node.type === 'image') return node.alt ?? '';
  return (node.children ?? []).map(inlineText).join('');
}

/**
 * The lines a block shows. A paragraph is one line; a list gives one per item; a table gives one per row, header row
 * first, its cells a space apart, since the data may hold only words the page shows (SEO-24); a code block gives its
 * own lines, since it can be the whole answer, as on "What's the address?"; a note or quote gives the lines of what it
 * holds.
 */
function blockLines(node: MarkdownNode): string[] {
  if (UNSEEN.has(node.type)) return [];
  if (node.type === 'code') return (node.value ?? '').split('\n');
  if (INLINE.has(node.type) || node.type === 'paragraph' || node.type === 'heading') return [oneLine(inlineText(node))];
  if (node.type === 'list') {
    return (node.children ?? []).map((item) => oneLine((item.children ?? []).flatMap(blockLines).join(' ')));
  }
  if (node.type === 'table') {
    return (node.children ?? []).map((row) => (row.children ?? []).map((cell) => oneLine(inlineText(cell))).join(' '));
  }
  return (node.children ?? []).flatMap(blockLines);
}

/** A heading's words as the page prints them, without a `{#id}` Docusaurus has not already taken out. */
function headingText(node: MarkdownNode): string {
  return oneLine(inlineText(node).replace(/\s*\{#[^}]*\}\s*$/, ''));
}

/**
 * The questions a page asks and their answers, or null when the page is not a Q&A page: more than half of its
 * second-level headings must be questions. The answer is everything under a question up to the next heading of its
 * level or higher, the page's closing line included when it follows the last question.
 *
 * @param blocks - the page's top-level nodes
 * @returns the page's FAQ entries in page order, or null
 */
export function faqEntries(blocks: readonly MarkdownNode[]): FaqEntry[] | null {
  const sections = blocks.flatMap((node, index) => (node.type === 'heading' && node.depth === 2 ? [index] : []));
  const asked = sections.filter((index) => QUESTION.test(headingText(blocks[index] ?? { type: 'text' })));
  if (asked.length === 0 || asked.length * 2 <= sections.length) return null;
  return asked.map((index) => {
    const next = blocks.findIndex((node, at) => at > index && node.type === 'heading' && (node.depth ?? 6) <= 2);
    const answer = blocks
      .slice(index + 1, next === -1 ? blocks.length : next)
      .flatMap(blockLines)
      .filter((text) => text !== '');
    return {
      '@type': 'Question',
      name: headingText(blocks[index] ?? { type: 'text' }),
      acceptedAnswer: { '@type': 'Answer', text: answer.join('\n') },
    };
  });
}

/**
 * Whether a page is one of the More from Zaions pages, which advertise the owner's other products.
 *
 * @param file - the page being compiled
 * @returns true when its front matter lists the `ecosystem` topic
 */
export function isHouseAd(file: PageFile): boolean {
  const topics = file.data?.frontMatter?.topics;
  return Array.isArray(topics) && topics.includes('ecosystem');
}

/**
 * The remark plugin, registered on the docs only (`docusaurus.config.ts`). It runs after Docusaurus's own plugins, so
 * heading ids are already out of the heading text and notes are in place, and it puts `<FAQPage questions="…"/>` in
 * front of the last block a Q&A page shows (the tree itself ends in Docusaurus's table-of-contents export). Not after
 * it: the theme takes the bottom margin off a page's last element, which would then be the data.
 *
 * @returns the transformer
 */
export default function faqPage(): (tree: MarkdownNode, file: PageFile) => void {
  return (tree, file) => {
    if (isHouseAd(file)) return;
    const blocks = tree.children ?? [];
    const entries = faqEntries(blocks);
    if (entries === null) return;
    const lastShown = blocks.reduce((at, node, index) => (UNSEEN.has(node.type) ? at : index), blocks.length);
    blocks.splice(lastShown, 0, {
      type: 'mdxJsxFlowElement',
      name: 'FAQPage',
      attributes: [{ type: 'mdxJsxAttribute', name: 'questions', value: JSON.stringify(entries) }],
      children: [],
    });
  };
}
