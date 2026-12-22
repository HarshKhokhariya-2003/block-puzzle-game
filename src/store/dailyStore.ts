import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { STORAGE_KEYS, STORAGE_VERSION } from '../constants';
import { zustandStorage } from '../services/persistence';

export interface DailyResult {
  score: number;
  lines: number;
}

interface DailyState {
  /**
   * One entry per local date that has been started. A key is present as soon as the daily game
   * starts (that is the one attempt); the value is null until the game is over.
   */
  results: Record<string, DailyResult | null>;
  /** Date of the daily game in progress, so its result is written to the right day. */
  activeDate: string | null;
}

interface DailyActions {
  markStarted: (date: string) => void;
  recordResult: (result: DailyResult) => void;
}

/** Daily challenge attempts and results, kept on this device. */
export const useDailyStore = create<DailyState & DailyActions>()(
  persist(
    set => ({
      results: {},
      activeDate: null,
      markStarted: date => set(s => ({
        results: date in s.results ? s.results : { ...s.results, [date]: null },
        activeDate: date,
      })),
      recordResult: result => set(s => {
        if (!s.activeDate) return s;
        return { results: { ...s.results, [s.activeDate]: result }, activeDate: null };
      }),
    }),
    {
      name: STORAGE_KEYS.daily,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => zustandStorage),
      partialize: s => ({ results: s.results, activeDate: s.activeDate }),
    },
  ),
);
