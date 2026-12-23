import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { STORAGE_KEYS, STORAGE_VERSION } from '../constants';
import { zustandStorage } from '../services/persistence';
import { DEFAULT_CUSTOM_BOARD_SIZE, type Difficulty } from '../game/engine/config';

export interface SettingsState {
  sound: boolean;
  music: boolean;
  haptics: boolean;
  reducedMotion: boolean;
  lowEffects: boolean;
  /** The first-game tutorial has already been shown on this installation. */
  tutorialFinished: boolean;
  /** Last grid size chosen for a custom game (9..20). */
  customBoardSize: number;
  /** Last difficulty chosen for a custom game. */
  customDifficulty: Difficulty;
}

interface SettingsActions {
  setSetting: <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => void;
  resetSettings: () => void;
}

export const defaultSettings: SettingsState = {
  sound: true,
  music: true,
  haptics: true,
  reducedMotion: false,
  lowEffects: false,
  tutorialFinished: false,
  customBoardSize: DEFAULT_CUSTOM_BOARD_SIZE,
  customDifficulty: 'medium',
};

export const useSettingsStore = create<SettingsState & SettingsActions>()(
  persist(
    set => ({
      ...defaultSettings,
      setSetting: (key, value) => set({ [key]: value } as Partial<SettingsState>),
      resetSettings: () => set(state => ({ ...defaultSettings, tutorialFinished: state.tutorialFinished })),
    }),
    {
      name: STORAGE_KEYS.settings,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => zustandStorage),
      partialize: s => ({
        sound: s.sound,
        music: s.music,
        haptics: s.haptics,
        reducedMotion: s.reducedMotion,
        lowEffects: s.lowEffects,
        tutorialFinished: s.tutorialFinished,
        customBoardSize: s.customBoardSize,
        customDifficulty: s.customDifficulty,
      }),
    },
  ),
);
