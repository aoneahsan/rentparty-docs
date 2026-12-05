/**
 * Finds the `**` a reader would see as asterisks, or as bold running on past where it was meant to stop (ISSUE-037).
 *
 * CommonMark lets a `**` run open only when it is left-flanking and close only when it is right-flanking, judged by
 * the character on each side: after punctuation, a closer needs a space or more punctuation next; before punctuation,
 * an opener needs a space or punctuation behind it. Japanese and Chinese put no space around `。`, `：` or a code
 * span, so `**名前。**ゲーム` never closes, and the next `**` on the line opens a second bold instead.
 */

const PUNCTUATION = /[\p{P}\p{S}]/u;

const blank = (char: string): boolean => char === '' || /\s/u.test(char);
const punctuation = (char: string): boolean => char !== '' && PUNCTUATION.test(char);
const canOpen = (before: string, after: string): boolean =>
  !blank(after) && (!punctuation(after) || blank(before) || punctuation(before));
const canClose = (before: string, after: string): boolean =>
  !blank(before) && (!punctuation(before) || blank(after) || punctuation(after));

/**
 * Lists every `**` in a Markdown or MDX file that cannot do the job its place gives it. Runs pair up within a line, in
 * order, as an author writes them; front matter, fenced blocks and code spans are left out.
 *
 * @param markdown - the file's text
 * @returns one `line N: "excerpt"` entry per run that cannot open or close, empty when every bold holds
 */
export function unclosableBold(markdown: string): string[] {
  const body = markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, (front) => '\n'.repeat(front.split('\n').length - 1));
  const found: string[] = [];
  let fenced = false;
  body.split(/\r?\n/).forEach((line, index) => {
    if (/^\s*(?:```|~~~)/.test(line)) {
      fenced = !fenced;
      return;
    }
    if (fenced) return;
    const masked = line.replace(/`[^`]*`/g, (code) => `\`${'x'.repeat(code.length - 2)}\``);
    [...masked.matchAll(/(?<!\\)\*{2,}/g)].forEach((run, order) => {
      const start = run.index;
      const end = start + run[0].length;
      const before = Array.from(masked.slice(0, start)).at(-1) ?? '';
      const after = Array.from(masked.slice(end))[0] ?? '';
      if (order % 2 === 0 ? canOpen(before, after) : canClose(before, after)) return;
      found.push(`line ${index + 1}: "${line.slice(Math.max(0, start - 12), end + 12)}"`);
    });
  });
  return found;
}
