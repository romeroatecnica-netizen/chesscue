export const CANONICAL_ORIGIN = 'https://chesscue.bastelar.com';

export type LangCode = 'en' | 'es' | 'fr' | 'de' | 'pt' | 'ar' | 'hi' | 'ru' | 'zh' | 'ja';

export interface LanguageMeta {
  code: LangCode;
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
  ogLocale: string;
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  {code: 'en', nativeName: 'English', englishName: 'English', dir: 'ltr', ogLocale: 'en_US'},
  {code: 'es', nativeName: 'Español', englishName: 'Spanish', dir: 'ltr', ogLocale: 'es_ES'},
  {code: 'fr', nativeName: 'Français', englishName: 'French', dir: 'ltr', ogLocale: 'fr_FR'},
  {code: 'de', nativeName: 'Deutsch', englishName: 'German', dir: 'ltr', ogLocale: 'de_DE'},
  {code: 'pt', nativeName: 'Português', englishName: 'Portuguese', dir: 'ltr', ogLocale: 'pt_PT'},
  {code: 'ar', nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl', ogLocale: 'ar_AR'},
  {code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', dir: 'ltr', ogLocale: 'hi_IN'},
  {code: 'ru', nativeName: 'Русский', englishName: 'Russian', dir: 'ltr', ogLocale: 'ru_RU'},
  {code: 'zh', nativeName: '中文', englishName: 'Chinese', dir: 'ltr', ogLocale: 'zh_CN'},
  {code: 'ja', nativeName: '日本語', englishName: 'Japanese', dir: 'ltr', ogLocale: 'ja_JP'},
];

export const DEFAULT_LANG: LangCode = 'en';

export function isSupportedLang(value: string | null | undefined): value is LangCode {
  if (!value) return false;
  return SUPPORTED_LANGUAGES.some((item) => item.code === value);
}

export function getLanguageMeta(lang: LangCode): LanguageMeta {
  return SUPPORTED_LANGUAGES.find((item) => item.code === lang) ?? SUPPORTED_LANGUAGES[0];
}

export function getCanonicalUrl(lang: LangCode): string {
  return lang === DEFAULT_LANG ? `${CANONICAL_ORIGIN}/` : `${CANONICAL_ORIGIN}/?lang=${lang}`;
}

export function getAllHreflangUrls(): Array<{hreflang: string; href: string}> {
  const links: Array<{hreflang: string; href: string}> = SUPPORTED_LANGUAGES.map((item) => ({
    hreflang: item.code,
    href: getCanonicalUrl(item.code),
  }));
  links.push({hreflang: 'x-default', href: `${CANONICAL_ORIGIN}/`});
  return links;
}

export function detectInitialLanguage(): LangCode {
  if (typeof window === 'undefined') return DEFAULT_LANG;
  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get('lang')?.toLowerCase();
  if (isSupportedLang(urlLang)) {
    return urlLang;
  }

  try {
    const stored = localStorage.getItem('chesscue_lang_v1');
    if (isSupportedLang(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access restrictions
  }

  const navLangs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const candidate of navLangs) {
    if (!candidate) continue;
    const base = candidate.toLowerCase().split('-')[0];
    if (isSupportedLang(base)) {
      return base;
    }
  }
  return DEFAULT_LANG;
}
