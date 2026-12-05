/**
 * Each docs language's `Intl` tag: the game's own formatting conventions (`intlTag()` in the game's
 * `src/i18n/locales.ts`) with the digits 0-9 pinned, so a date or a price on a docs page reads as it does in the game.
 * The game's compare contract test holds the two equal.
 */
export const INTL_TAGS: Readonly<Record<string, string>> = {
  en: 'en-US-u-nu-latn',
  'zh-Hans': 'zh-Hans-CN-u-nu-latn',
  hi: 'hi-IN-u-nu-latn',
  es: 'es-419-u-nu-latn',
  ar: 'ar-u-nu-latn',
  fr: 'fr-FR-u-nu-latn',
  'pt-BR': 'pt-BR-u-nu-latn',
  ru: 'ru-RU-u-nu-latn',
  ja: 'ja-JP-u-nu-latn',
  ur: 'ur-PK-u-nu-latn',
};
