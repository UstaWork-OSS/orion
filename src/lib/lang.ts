import type { Lang, Localized } from '@/lib/contract';

export const LANG_COOKIE = 'orion_lang';
export const DEFAULT_LANG: Lang = 'en';

/** The language a stored value stands for; anything unknown is English. */
export function toLang(value: string | undefined): Lang {
  return value === 'tr' || value === 'en' ? value : DEFAULT_LANG;
}

/** The text in one language, in English when that language has none. */
export function localize(text: Localized, lang: Lang): string {
  return text[lang] || text.en;
}

/** Keeps the chosen language for a year. Browser only. */
export function rememberLang(lang: Lang): void {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
}
