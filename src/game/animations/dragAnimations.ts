/**
 * Worklet animation helpers for picking a piece up, and returning it to the tray.
 * They only write shared values, so they run unchanged from the UI thread (gestures) or the JS
 * thread (cancel on pause/background). When `motion` is false every animation jumps to its end value.
 */
import { Easing, cancelAnimation, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import type { AnimationConfig } from './animationConfig';
import type { DragShared, SlotDragValues } from '../gestures/drag.types';

const easeOut = Easing.out(Easing.cubic);

/** Animates `sv` to `to`. `done(finished)` fires when it ends (immediately when motion is off). */
export function animateTo(
  sv: SharedValue<number>,
  to: number,
  ms: number,
  motion: boolean,
  done?: (finished: boolean) => void,
): void {
  'worklet';
  if (!motion || ms <= 0) {
    cancelAnimation(sv);
    sv.value = to;
    if (done) done(true);
    return;
  }
  sv.value = withTiming(to, { duration: ms, easing: easeOut }, finished => {
    'worklet';
    if (done) done(!!finished);
  });
}

/** Stops every running animation of a slot and puts the floating piece at rest in the tray. */
export function resetSlotValues(v: SlotDragValues): void {
  'worklet';
  cancelAnimation(v.pickup);
  cancelAnimation(v.grow);
  cancelAnimation(v.magnet);
  cancelAnimation(v.previewAlpha);
  cancelAnimation(v.previewValid);
  cancelAnimation(v.shakeX);
  cancelAnimation(v.landScale);
  v.pickup.value = 0;
  v.grow.value = 0;
  v.magnet.value = 0;
  v.previewAlpha.value = 0;
  v.previewValid.value = 0;
  v.previewOn.value = 0;
  v.shakeX.value = 0;
  v.landScale.value = 1;
  v.snapRow.value = -100;
  v.snapCol.value = -100;
  v.floatOpacity.value = 0;
}

/** Lifts the piece: it grows to board size and rises toward the finger without jumping. */
export function pickUp(v: SlotDragValues, shared: DragShared, anim: AnimationConfig, motion: boolean): void {
  'worklet';
  resetSlotValues(v);
  cancelAnimation(shared.lineAlpha);
  shared.lineAlpha.value = 0;
  shared.lineMask.value = 0;
  v.floatOpacity.value = 1;
  animateTo(v.pickup, 1, anim.pickupMs, motion);
  animateTo(v.grow, 1, anim.growMs, motion);
}

/** Smoothly fades the placement preview and line glow out. */
export function hidePreview(v: SlotDragValues, shared: DragShared, anim: AnimationConfig, motion: boolean): void {
  'worklet';
  v.previewOn.value = 0;
  animateTo(v.previewAlpha, 0, anim.previewFadeMs, motion);
  animateTo(shared.lineAlpha, 0, anim.previewFadeMs, motion);
}

/**
 * Flies the piece back to its tray slot at tray size with a small horizontal shake. `done` is
 * called once it has landed so the caller can reveal the tray piece and unlock input.
 */
export function returnToTray(
  v: SlotDragValues,
  shared: DragShared,
  anim: AnimationConfig,
  boardCell: number,
  motion: boolean,
  done: () => void,
): void {
  'worklet';
  animateTo(v.magnet, 0, anim.previewFadeMs, motion);
  hidePreview(v, shared, anim, motion);
  animateTo(v.grow, 0, anim.returnMs, motion);
  if (motion && anim.shakeMs > 0) {
    const a = boardCell * anim.shakeAmplitude;
    const step = anim.shakeMs / 5;
    v.shakeX.value = withSequence(
      withTiming(a, { duration: step / 2 }),
      withTiming(-a, { duration: step }),
      withTiming(a * 0.6, { duration: step }),
      withTiming(-a * 0.6, { duration: step }),
      withTiming(0, { duration: step / 2 }),
    );
  }
  animateTo(v.pickup, 0, anim.returnMs, motion, finished => {
    'worklet';
    if (finished) done();
  });
}
