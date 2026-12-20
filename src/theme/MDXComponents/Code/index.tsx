import { Children, type ComponentProps, type ReactNode } from 'react';
import CodeInline from '@theme/CodeInline';
import type CodeBlockType from '@theme/CodeBlock';

type Props = ComponentProps<'code'>;

/** The theme's rule: text with no line break sits inline; anything else, an empty block included, is a block. */
function shouldBeInline(props: Props): boolean {
  return (
    typeof props.children !== 'undefined' &&
    Children.toArray(props.children).every((child) => typeof child === 'string' && !child.includes('\n'))
  );
}

let codeBlock: typeof CodeBlockType | undefined;

/**
 * The theme's code block, and the highlighter it imports (Prism and its grammars), evaluated the first time a page
 * shows a code block instead of on every page at start-up (plugins/lazy-highlighter.ts). A require, not an import: an
 * import is evaluated with this module, on every page, and a require where it is called. The code stays in the same
 * script, so nothing waits on a download and the page's HTML and its hydration are what they were.
 */
function loadCodeBlock(): typeof CodeBlockType {
  codeBlock ??= (require('@theme/CodeBlock') as { default: typeof CodeBlockType }).default;
  return codeBlock;
}

/** Markdown's `code`: inline code as the theme sets it, a block through the code block loaded on first use. */
export default function MDXCode(props: Props): ReactNode {
  if (shouldBeInline(props)) return <CodeInline {...props} />;
  const CodeBlock = loadCodeBlock();
  const { children, ...rest } = props;
  return <CodeBlock {...rest}>{children}</CodeBlock>;
}
