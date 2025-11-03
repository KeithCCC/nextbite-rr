import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type FastPreset = number; // hours (allow 1..24)
export type FastStatus = 'idle' | 'running' | 'completed' | 'aborted';

export interface FastSession {
  id: string;
  startAt: number; // epoch ms
  endAt?: number; // epoch ms
  plannedEndAt?: number; // epoch ms
  targetHours: FastPreset;
  status: FastStatus;
  success?: boolean;
  durationMin?: number;
}

export interface NextbiteState {
  schemaVersion: number;
  lang?: string; // i18n override
  preset: FastPreset;
  current?: FastSession;
  history: FastSession[]; // newest first
  setLang: (lang: string) => void;
  setPreset: (p: FastPreset) => void;
  start: (startAt?: number) => void;
  setStartAt: (startAt: number) => void; // absolute set
  updateStart: (offsetMinutes: number) => void; // quick offset
  stop: (aborted?: boolean) => void;
  reconcileOnResume: () => void; // auto-complete and TZ/DST
}

const SCHEMA_VERSION = 1;
const MAX_HISTORY = 500;

const uuid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

const ms = (h: number) => h * 60 * 60 * 1000;

const clampBackdate = (startAt: number) => {
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const min = Date.now() - sevenDaysMs;
  return Math.max(startAt, min);
};

export const useNBStore = create<NextbiteState>()(
  persist(
  (set: any, get: any) => ({
      schemaVersion: SCHEMA_VERSION,
      lang: undefined,
      preset: 16,
      current: undefined,
      history: [],
  setLang: (lang: string) => set({ lang }),
  setPreset: (p: FastPreset) => {
        const s = get();
        const now = Date.now();
        if (s.current && s.current.status === 'running') {
          const plannedEndAt = s.current.startAt + ms(p);
          set({ current: { ...s.current, targetHours: p, plannedEndAt } });
        } else {
          set({ preset: p });
        }
      },
  start: (startAt?: number) => {
        const s = get();
        // Prevent future start times; interpret as "start now" if a future timestamp is passed
        const requested = typeof startAt === 'number' ? startAt : Date.now();
        const noFuture = Math.min(requested, Date.now());
        const clamped = clampBackdate(noFuture);
        const plannedEndAt = clamped + ms(s.preset);
        const current: FastSession = {
          id: uuid(),
          startAt: clamped,
          plannedEndAt,
          targetHours: s.preset,
          status: 'running',
        };
        set({ current });
      },
  setStartAt: (newStartAt: number) => {
        const s = get();
        if (!s.current) return;
        const noFuture = Math.min(newStartAt, Date.now());
        const startAt = clampBackdate(noFuture);
        const plannedEndAt = startAt + ms(s.current.targetHours);
        set({ current: { ...s.current, startAt, plannedEndAt } });
      },
  updateStart: (offsetMinutes: number) => {
        const s = get();
        if (!s.current) return;
        const offsetMs = offsetMinutes * 60 * 1000;
        const proposed = s.current.startAt + offsetMs;
        const now = Date.now();
        const futureSafe = Math.min(proposed, now); // no future start
        const startAt = clampBackdate(futureSafe);
        const plannedEndAt = startAt + ms(s.current.targetHours);
        set({ current: { ...s.current, startAt, plannedEndAt } });
      },
  stop: (aborted?: boolean) => {
        const s = get();
        if (!s.current) return;
        const actualStop = Date.now();
        let endAt: number;
        let status: FastStatus;
        let success: boolean;
        if (aborted) {
          status = 'aborted';
          endAt = actualStop;
          success = false;
        } else {
          status = 'completed';
          const pe = s.current.plannedEndAt ?? actualStop;
          endAt = Math.max(pe, actualStop);
          success = true;
        }
        const durationMin = Math.floor((endAt - s.current.startAt) / 60000);
        const finished: FastSession = {
          ...s.current,
          status,
          endAt,
          success,
          durationMin,
        };
        const history = [finished, ...s.history].slice(0, MAX_HISTORY);
        set({ current: undefined, history });
      },
      reconcileOnResume: () => {
        const s = get();
        if (!s.current) return;
        const now = Date.now();
        // Recompute plannedEndAt for TZ/DST by keeping intended local duration
        const planned = s.current.startAt + ms(s.current.targetHours);
        let current = { ...s.current, plannedEndAt: planned };
        // Don't auto-complete - let the timer continue running past planned end time
        // User can manually stop when they want
        set({ current });
      },
    }),
    {
      name: 'nb/state',
      version: SCHEMA_VERSION,
      storage: createJSONStorage(() => AsyncStorage as any),
      // migration stub
      migrate: async (persisted, version) => {
        return persisted as any;
      },
      partialize: (s) => ({
        schemaVersion: s.schemaVersion,
        lang: s.lang,
        preset: s.preset,
        current: s.current,
        history: s.history,
      }),
    }
  )
);
