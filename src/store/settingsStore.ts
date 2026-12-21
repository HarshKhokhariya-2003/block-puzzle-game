import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { STORAGE_KEYS, STORAGE_VERSION } from '../constants';
import { zustandStorage } from '../services/persistence';

export interface SettingsState {
  sound: boolean;
  music: boolean;
  haptics: boolean;
  reducedMotion: boolean;
  lowEffects: boolean;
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
};

export const useSettingsStore = create<SettingsState & SettingsActions>()(
  persist(
    set => ({
      ...defaultSettings,
      setSetting: (key, value) => set({ [key]: value } as Partial<SettingsState>),
      resetSettings: () => set(defaultSettings),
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
      }),
    },
  ),
);
