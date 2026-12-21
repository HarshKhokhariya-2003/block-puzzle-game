import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { STORAGE_KEYS, STORAGE_VERSION } from '../constants';
import { zustandStorage } from '../services/persistence';

export interface StatsState {
  bestScore: number;
  gamesPlayed: number;
  blocksPlaced: number;
  linesCleared: number;
  highestCombo: number;
  playTimeMs: number;
}

export const defaultStats: StatsState = {
  bestScore: 0,
  gamesPlayed: 0,
  blocksPlaced: 0,
  linesCleared: 0,
  highestCombo: 0,
  playTimeMs: 0,
};

export interface GameResult {
  score: number;
  blocksPlaced: number;
  linesCleared: number;
  maxCombo: number;
  durationMs: number;
}

interface StatsActions {
  /** Returns true when the result set a new best score. */
  recordGame: (result: GameResult) => boolean;
  resetStats: () => void;
}

export const useStatsStore = create<StatsState & StatsActions>()(
  persist(
    (set, get) => ({
      ...defaultStats,
      recordGame: r => {
        const s = get();
        const isRecord = r.score > s.bestScore;
        set({
          bestScore: Math.max(s.bestScore, r.score),
          gamesPlayed: s.gamesPlayed + 1,
          blocksPlaced: s.blocksPlaced + r.blocksPlaced,
          linesCleared: s.linesCleared + r.linesCleared,
          highestCombo: Math.max(s.highestCombo, r.maxCombo),
          playTimeMs: s.playTimeMs + r.durationMs,
        });
        return isRecord;
      },
      resetStats: () => set(defaultStats),
    }),
    {
      name: STORAGE_KEYS.stats,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => zustandStorage),
      partialize: s => ({
        bestScore: s.bestScore,
        gamesPlayed: s.gamesPlayed,
        blocksPlaced: s.blocksPlaced,
        linesCleared: s.linesCleared,
        highestCombo: s.highestCombo,
        playTimeMs: s.playTimeMs,
      }),
    },
  ),
);
