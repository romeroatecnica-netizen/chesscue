import {LangCode} from '../config/site';
import {TRANSLATIONS_WESTERN} from './enEsFrDePt';
import {TRANSLATIONS_EASTERN} from './arHiRuZhJa';
import {TranslationBundle, TranslationsMap} from './types';

export * from './types';

export const TRANSLATIONS: TranslationsMap = {
  ...TRANSLATIONS_WESTERN,
  ...TRANSLATIONS_EASTERN,
};

export function getTranslations(lang: LangCode): TranslationBundle {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.en;
}

export function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : `{${key}}`
  );
}
