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
  animateTo(v.pickup, 1, anim.placeMs, motion);
  animateTo(v.grow, 1, anim.placeMs, motion);
  animateTo(v.magnet, 1, anim.placeMs, motion, finished => {
    'worklet';
    if (!finished) return;
    v.pickup.value = 1;
    v.grow.value = 1;
    onLanded();
  });
}
