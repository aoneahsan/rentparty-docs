/**
 * Every word the site's own components print through Docusaurus's translate API, with its English, so `locale-proof`
 * can hold each language's `code.json` to them. Static ids are read from the source under `src/`; ids a component
 * builds from data are listed in `dataWords` beside the data they come from. A call this file cannot read fails the
 * build, so a new component can never slip past the check unread.
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { CURRENT_SURFACE, PLATFORMS } from '../src/data/platforms';

/** The id prefixes a component builds from data; `dataWords` lists every id under each. */
const DATA_PREFIXES = ['rentparty.ecosystem.products.', 'rentparty.apps.', 'docs.compare.data.'] as const;

const QUOTES = new Set(["'", '"', '`']);
const OPENERS: Readonly<Record<string, string>> = { '{': '}', '(': ')', '[': ']' };

/** A string literal's text, or, for a template that interpolates, the text before its first `${`. */
type Literal = { value: string; dynamic: boolean };

/** The index just past the string that opens at `start`, stepping over escapes and `${…}` parts. */
function skipString(source: string, start: number): number {
  const quote = source[start];
  for (let index = start + 1; index < source.length; index += 1) {
    const char = source[index];
    if (char === '\\') {
      index += 1;
    } else if (quote === '`' && char === '$' && source[index + 1] === '{') {
      index = skipBracket(source, index + 1) - 1;
    } else if (char === quote) {
      return index + 1;
    }
  }
  return source.length;
}

/** The index just past the bracket that closes the one opening at `start`, stepping over strings. */
function skipBracket(source: string, start: number): number {
  const expected: string[] = [];
  for (let index = start; index < source.length; index += 1) {
    const char = source[index] as string;
    if (QUOTES.has(char)) {
      index = skipString(source, index) - 1;
    } else if (OPENERS[char] !== undefined) {
      expected.push(OPENERS[char] as string);
    } else if (char === expected.at(-1)) {
      expected.pop();
      if (expected.length === 0) return index + 1;
    }
  }
  return source.length;
}

/** The literal opening at `start`, unescaped; undefined when no string starts there. */
function readLiteral(source: string, start: number): Literal | undefined {
  const quote = source[start];
  if (quote === undefined || !QUOTES.has(quote)) return undefined;
  let value = '';
  for (let index = start + 1; index < source.length; index += 1) {
    const char = source[index] as string;
    if (char === '\\') {
      const next = source[index + 1] ?? '';
      if (next === 'u' && /^[0-9a-fA-F]{4}$/.test(source.slice(index + 2, index + 6))) {
        value += String.fromCharCode(Number.parseInt(source.slice(index + 2, index + 6), 16));
        index += 5;
      } else {
        value += next === 'n' ? '\n' : next;
        index += 1;
      }
    } else if (quote === '`' && char === '$' && source[index + 1] === '{') {
      return { value, dynamic: true };
    } else if (char === quote) {
      return { value, dynamic: false };
    } else {
      value += char;
    }
  }
  return undefined;
}

function skipSpace(source: string, start: number): number {
  let index = start;
  while (/\s/.test(source[index] ?? '')) index += 1;
  return index;
}

/** A top-level `name: '…'` property of an object literal's body. */
function readProperty(body: string, name: string): Literal | 'unreadable' | undefined {
  for (let index = 0; index < body.length; index += 1) {
    const char = body[index] as string;
    if (QUOTES.has(char)) {
      index = skipString(body, index) - 1;
    } else if (OPENERS[char] !== undefined) {
      index = skipBracket(body, index) - 1;
    } else if (body.startsWith(name, index) && !/[\w$]/.test(body[index - 1] ?? '')) {
      const colon = skipSpace(body, index + name.length);
      if (body[colon] !== ':') continue;
      return readLiteral(body, skipSpace(body, colon + 1)) ?? 'unreadable';
    }
  }
  return undefined;
}

type Call = { id?: Literal | 'unreadable'; message?: string };

/** `translate({ id, message }, values)`: the first argument must be an object literal. */
function readTranslateCall(source: string, start: number): Call {
  const open = skipSpace(source, start + 'translate('.length);
  if (source[open] !== '{') return { id: 'unreadable' };
  const body = source.slice(open + 1, skipBracket(source, open) - 1);
  const message = readProperty(body, 'message');
  return { id: readProperty(body, 'id'), message: typeof message === 'object' && !message.dynamic ? message.value : undefined };
}

/** `<Translate id="…" values={…}>{'…'}</Translate>`, or with plain text between the tags. */
function readTranslateElement(source: string, start: number): Call {
  let id: Literal | 'unreadable' | undefined;
  let index = start + '<Translate'.length;
  for (; index < source.length; index += 1) {
    const char = source[index] as string;
    if (char === '{') {
      index = skipBracket(source, index) - 1;
    } else if (QUOTES.has(char)) {
      index = skipString(source, index) - 1;
    } else if (char === '/' && source[index + 1] === '>') {
      return { id };
    } else if (char === '>') {
      break;
    } else if (source.startsWith('id', index) && /\s/.test(source[index - 1] ?? '')) {
      const equals = skipSpace(source, index + 2);
      if (source[equals] !== '=') continue;
      const value = skipSpace(source, equals + 1);
      id = source[value] === '{' ? readLiteral(source, skipSpace(source, value + 1)) : readLiteral(source, value);
      id ??= 'unreadable';
      index = source[value] === '{' ? skipBracket(source, value) - 1 : skipString(source, value) - 1;
    }
  }
  const close = source.indexOf('</Translate>', index);
  const children = source.slice(index + 1, close === -1 ? index + 1 : close).trim();
  if (children.startsWith('{') && children.endsWith('}')) {
    const literal = readLiteral(children, skipSpace(children, 1));
    return { id, message: literal !== undefined && !literal.dynamic ? literal.value : undefined };
  }
  return { id, message: /[{<]/.test(children) ? undefined : children.replace(/\s+/g, ' ') };
}

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const name = path.join(folder, entry.name);
    if (entry.isDirectory()) return sourceFiles(name);
    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts') ? [name] : [];
  });
}

/** Ids built from data, with the English each component passes beside them. */
function dataWords(siteDir: string): Map<string, string> {
  const data = <T,>(file: string): T => JSON.parse(readFileSync(path.join(siteDir, 'src', 'data', file), 'utf8')) as T;
  const words = new Map<string, string>();
  // EcosystemDirectory: each card's line.
  for (const card of data<readonly { id: string; angle: string }[]>('ecosystem-cards.json')) {
    words.set(`rentparty.ecosystem.products.${card.id}`, card.angle);
  }
  // AppsList: each surface's card; the surface the reader is in shows no button.
  for (const platform of PLATFORMS) {
    for (const field of ['name', 'title', 'text'] as const) {
      words.set(`rentparty.apps.${platform.id}.${field}`, platform[field]);
    }
    if (platform.id !== CURRENT_SURFACE) words.set(`rentparty.apps.${platform.id}.cta`, platform.cta);
  }
  // RivalFacts: each feature row and each rival's price note.
  const facts = data<{
    features: readonly { key: string; label: string }[];
    competitors: readonly { slug: string; prices: readonly { plan: string; note: string }[] }[];
  }>('compare-facts.json');
  for (const { key, label } of facts.features) words.set(`docs.compare.data.feature.${key}`, label);
  for (const rival of facts.competitors) {
    for (const price of rival.prices) {
      if (price.note !== '') words.set(`docs.compare.data.${rival.slug}.note.${price.plan}`, price.note);
    }
  }
  return words;
}

/**
 * Every id the site's components translate, mapped to its English where the source states it.
 *
 * @param siteDir - the site root
 * @returns id → English message (undefined when the source gives none, such as a theme id with no default here)
 * @throws when a call's id is neither a literal nor built under a prefix `dataWords` lists
 */
export function codeWords(siteDir: string): Map<string, string | undefined> {
  const words = new Map<string, string | undefined>(dataWords(siteDir));
  for (const file of sourceFiles(path.join(siteDir, 'src'))) {
    const source = readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '))
      .replace(/^\s*\/\/.*$/gm, (comment) => ' '.repeat(comment.length));
    for (const match of source.matchAll(/\btranslate\(|<Translate\b/g)) {
      const call = match[0] === '<Translate'
        ? readTranslateElement(source, match.index)
        : readTranslateCall(source, match.index);
      const where = `${path.relative(siteDir, file)}:${source.slice(0, match.index).split('\n').length}`;
      if (call.id === undefined || call.id === 'unreadable') {
        throw new Error(`locale-proof: ${where} translates an id this check cannot read; give it a literal id`);
      }
      if (call.id.dynamic) {
        const prefix = call.id.value;
        if (!DATA_PREFIXES.some((known) => prefix.startsWith(known))) {
          throw new Error(`locale-proof: ${where} builds its id from data; list that data in plugins/code-words.ts`);
        }
        continue;
      }
      if (!words.has(call.id.value) || words.get(call.id.value) === undefined) words.set(call.id.value, call.message);
    }
  }
  return words;
}
