import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StateStorage } from 'zustand/middleware';

/** AsyncStorage adapter for zustand's persist middleware. Errors never crash the app. */
export const zustandStorage: StateStorage = {
  getItem: async name => {
    try {
      return await AsyncStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: async (name, value) => {
    try {
      await AsyncStorage.setItem(name, value);
    } catch {
      /* ignore write failure; state stays in memory */
    }
  },
  removeItem: async name => {
    try {
      await AsyncStorage.removeItem(name);
    } catch {
      /* ignore */
    }
  },
};
