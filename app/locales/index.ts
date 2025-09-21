import en from './en';
import ja from './ja';

const resources = { en, ja };

export function t(lang: 'en' | 'ja', key: string): string {
  const keys = key.split('.');
  let value: any = resources[lang];
  for (const k of keys) {
    value = value?.[k];
    if (value === undefined) return key;
  }
  return typeof value === 'string' ? value : key;
}