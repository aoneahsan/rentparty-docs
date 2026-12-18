/**
 * Finds the links a reader taps as buttons: the ones in a line or a table cell that holds nothing but links, such as
 * "Visit ZTools · Back to all products" or a table's column of pages. A link inside a sentence is as tall as its line,
 * and that is fine; one that stands alone has to be a 44px target on a touch screen (C-07), and CSS cannot tell the two
 * apart. This remark plugin gives every such link the class `rp-reach`, which `src/css/touch.css` sizes, so no page
 * marks its links by hand and no translation can forget to. A component that draws a lone link adds the class itself.
 *
 * It also binds a separator dot or a dash to the word before it, so a line never starts with "·" or "—".
 */
import type { MarkdownNode } from './faq-page';

/** A Markdown node with the attributes its HTML element will carry. */
interface MarkedNode extends MarkdownNode {
  data?: { hProperties?: Record<string, unknown> };
  children?: MarkedNode[];
}

/** The class a link that stands alone carries. */
export const REACH = 'rp-reach';

/** The blocks that can hold a line of links. */
const BLOCKS = new Set(['paragraph', 'tableCell']);

/** Text that only changes how a link looks, so a bold link still counts as a link. */
const STYLES = new Set(['strong', 'emphasis']);

/** A letter or a digit in any script: the sign of words beside the links. */
const WORDS = /[\p{L}\p{N}]/u;

/**
 * The links of a block that shows nothing else. Separators and full stops between or after them don't count as words.
 *
 * @param block - a paragraph or a table cell
 * @returns its links, or an empty list when it carries words, code or a picture of its own
 */
export function loneLinks(block: MarkedNode): MarkedNode[] {
  const links: MarkedNode[] = [];
  const onlyLinks = (node: MarkedNode): boolean => {
    if (node.type === 'link') return links.push(node) > 0;
    if (node.type === 'text') return !WORDS.test(node.value ?? '');
    return STYLES.has(node.type) && (node.children ?? []).every(onlyLinks);
  };
  return (block.children ?? []).every(onlyLinks) ? links : [];
}

/** A separator dot or a dash after a space, which a line could otherwise start with. */
const LOOSE_MARK = / ([·—–])/g;

/**
 * Turns the space before every separator dot and dash in a block's text into a no-break space.
 *
 * @param node - a block, or anything inside one
 */
function bindDots(node: MarkedNode): void {
  if (node.type === 'text' && node.value !== undefined) node.value = node.value.replace(LOOSE_MARK, '\u00a0$1');
  node.children?.forEach(bindDots);
}

/**
 * The remark plugin, registered on the docs and the blog (`docusaurus.config.ts`).
 *
 * @returns the transformer
 */
export default function markLoneLinks(): (tree: MarkedNode) => void {
  const visit = (node: MarkedNode): void => {
    if (BLOCKS.has(node.type)) {
      for (const link of loneLinks(node)) {
        link.data = { ...link.data, hProperties: { ...link.data?.hProperties, className: [REACH] } };
      }
      bindDots(node);
      return;
    }
    node.children?.forEach(visit);
  };
  return visit;
}
