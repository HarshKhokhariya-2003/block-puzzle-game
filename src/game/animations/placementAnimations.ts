import { Easing, withSequence, withTiming } from 'react-native-reanimated';
import type { AnimationConfig } from './animationConfig';
import type { SlotDragValues } from '../gestures/drag.types';
import { animateTo } from './dragAnimations';

/**
 * Pulls the piece the rest of the way into the snapped cell and fades the preview. `onLanded`
 * fires when it sits exactly on the board, which is when the engine move is committed.
 */
export function snapToCell(v: SlotDragValues, anim: AnimationConfig, motion: boolean, onLanded: () => void): void {
  'worklet';
  animateTo(v.previewAlpha, 0, anim.previewFadeMs, motion);
  animateTo(v.magnet, 1, anim.placeMs, motion, finished => {
    'worklet';
    if (finished) onLanded();
  });
}

/** Quick scale bounce on the landed piece (skipped under reduced motion). */
export function landBounce(v: SlotDragValues, anim: AnimationConfig, motion: boolean, done: () => void): void {
  'worklet';
  if (!motion || anim.landBounceMs <= 0) {
    done();
    return;
  }
  const up = anim.landBounceMs * 0.4;
  const down = anim.landBounceMs * 0.6;
  v.landScale.value = withSequence(
    withTiming(anim.landBounceScale, { duration: up, easing: Easing.out(Easing.quad) }),
    withTiming(1, { duration: down, easing: Easing.inOut(Easing.quad) }, finished => {
      'worklet';
      if (finished) done();
    }),
  );
}
