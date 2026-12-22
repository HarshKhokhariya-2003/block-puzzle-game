import HapticFeedback, { HapticFeedbackTypes } from 'react-native-haptic-feedback';
import type { GameCue } from '../audio';

const patterns = {
  place: HapticFeedbackTypes.impactLight,
  invalid: HapticFeedbackTypes.notificationWarning,
  clear: HapticFeedbackTypes.impactMedium,
  combo: HapticFeedbackTypes.notificationSuccess,
  record: HapticFeedbackTypes.notificationSuccess,
  gameOver: HapticFeedbackTypes.notificationError,
} satisfies Record<GameCue, HapticFeedbackTypes>;

export function playHaptic(cue: GameCue): void {
  HapticFeedback.trigger(patterns[cue]);
}
