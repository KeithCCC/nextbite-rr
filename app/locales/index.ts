import en from './en';
import ja from './ja';
import es from './es';
import zhCN from './zh-CN';
import zhTW from './zh-TW';
import ko from './ko';

const resources = {
  en,
  ja,
  es,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  ko,
} as const;

export type Lang = keyof typeof resources;

export function t(lang: Lang, key: string): string {
  const pack = resources[lang] ?? resources.en;
  const path = key.split('.');
  let v: any = pack;
  for (const k of path) {
    v = v?.[k];
    if (v === undefined) break;
  }
  if (typeof v === 'string') return v;
  if (v !== undefined) {
    console.warn('i18n non-string value', { lang, key, type: typeof v, value: v });
    try {
      return String(v);
    } catch {
      // fall through to English fallback
    }
  }
  // Fallback to English
  let fe: any = resources.en;
  for (const k of path) fe = fe?.[k];
  return typeof fe === 'string' ? fe : key;
}
