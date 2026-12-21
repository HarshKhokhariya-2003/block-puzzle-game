import HapticFeedback from 'react-native-haptic-feedback';

/** Thin wrapper; the settings-aware HapticsManager arrives in Phase 7. */
export function lightImpact(): void {
  HapticFeedback.trigger('impactLight');
}
