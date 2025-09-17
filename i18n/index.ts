import Polyglot from 'node-polyglot';
import * as Localization from 'expo-localization';
import { useNBStore } from '../store/store';

const en = {
  tabs: { timer: 'Timer', history: 'History' },
  timer: {
    title: 'Intermittent Fasting',
    start: 'Start',
    stop: 'Stop',
    update: 'Update',
    remaining: 'Remaining',
    preset: { h12: '12h', h14: '14h', h16: '16h', h18: '18h' },
  },
  history: { title: 'History', status: { success: 'Success', aborted: 'Aborted' } },
};

const ja = {
  tabs: { timer: 'タイマー', history: '履歴' },
  timer: {
    title: '断続的断食',
    start: '開始',
    stop: '停止',
    update: '更新',
    remaining: '残り時間',
    preset: { h12: '12h', h14: '14h', h16: '16h', h18: '18h' },
  },
  history: { title: '履歴', status: { success: '成功', aborted: '中断' } },
};

const dictionaries: Record<string, any> = { en, ja };

export function useI18n() {
  const lang = useNBStore((s) => s.lang);
  const locale = lang || (Localization.locale?.startsWith('ja') ? 'ja' : 'en');
  const polyglot = new Polyglot({ phrases: dictionaries[locale] || en, locale });
  return polyglot;
}
