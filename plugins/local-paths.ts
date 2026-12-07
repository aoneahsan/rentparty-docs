/**
 * The bundle gate of every docs site (docs-sites law, 2026-11-25): no client script may carry this machine's folders.
 * Docusaurus writes the route registry and the whole site config into the bundle, so an absolute path handed to either
 * would publish the build machine's layout and give every machine different chunk names. `site-pages` runs it first in
 * its `postBuild`, once per locale.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Throws when any built script holds the site's own folder, written with forward slashes or with the escaped
 * backslashes a JS string carries.
 *
 * @param outDir - the locale's build folder
 * @param siteDir - the site's folder on this machine (`context.siteDir`)
 */
export function assertNoLocalPaths(outDir: string, siteDir: string): void {
  const jsDir = path.join(outDir, 'assets', 'js');
  const forms = [siteDir.split(path.sep).join('/'), siteDir.split(path.sep).join('\\\\')];
  for (const file of readdirSync(jsDir).filter((name) => name.endsWith('.js'))) {
    const text = readFileSync(path.join(jsDir, file), 'utf8');
    const found = forms.find((form) => text.includes(form));
    if (found !== undefined) throw new Error(`site-pages: ${file} carries the local path ${found}`);
  }
}
