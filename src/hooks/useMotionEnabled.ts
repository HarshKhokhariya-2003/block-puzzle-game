import { useReducedMotion } from 'react-native-reanimated';
import { useSettingsStore } from '../store/settingsStore';

/** False when the OS or the in-app setting asks for reduced motion. */
export function useMotionEnabled(): boolean {
  const osReduced = useReducedMotion();
  const appReduced = useSettingsStore(s => s.reducedMotion);
  return !(osReduced || appReduced);
}
