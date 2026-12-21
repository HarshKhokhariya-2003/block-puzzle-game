import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { returnToTray, pickUp, animateTo, resetSlotValues } from '../animations/dragAnimations';
import { landBounce, snapToCell } from '../animations/placementAnimations';
import { createAnimationConfig, type AnimationConfig } from '../animations/animationConfig';
import { createDragConfig, type DragConfig } from './dragConfig';
import { DragPhase, type DragGeometry, type DragShared, type DragSettings, type PlacementTable, type SlotDragValues } from './drag.types';
import { encodeLines } from './dragMath';
import { updatePreview } from './useDragPreview';
import type { MoveResult } from '../types/game.types';

const EMPTY_GEOMETRY: DragGeometry = { boardX: 0, boardY: 0, boardPadding: 0, cell: 1, lift: 0, slots: [] };

/** One set of per-slot shared values. The returned object is stable across renders. */
function useSlotValues(): SlotDragValues {
  const fingerX = useSharedValue(0);
  const fingerY = useSharedValue(0);
  const pickup = useSharedValue(0);
  const grow = useSharedValue(0);
  const magnet = useSharedValue(0);
  const snapRow = useSharedValue(-100);
  const snapCol = useSharedValue(-100);
  const previewAlpha = useSharedValue(0);
  const previewValid = useSharedValue(0);
  const previewOn = useSharedValue(0);
  const shakeX = useSharedValue(0);
  const landScale = useSharedValue(1);
  const floatOpacity = useSharedValue(0);
  // A fresh object every render would change every callback that depends on it (including the
  // unmount reset), so memoise on the shared values themselves.
  return useMemo(
    () => ({ fingerX, fingerY, pickup, grow, magnet, snapRow, snapCol, previewAlpha, previewValid, previewOn, shakeX, landScale, floatOpacity }),
    [fingerX, fingerY, pickup, grow, magnet, snapRow, snapCol, previewAlpha, previewValid, previewOn, shakeX, landScale, floatOpacity],
  );
}

/** Copy of the per-slot hidden keys with one entry replaced (runs on either thread). */
function withKey(keys: number[], slot: number, key: number): number[] {
  'worklet';
  const next = keys.slice();
  next[slot] = key;
  return next;
}

const isActive = (phase: number) => {
  'worklet';
  return (
    phase === DragPhase.PickingUp ||
    phase === DragPhase.Dragging ||
    phase === DragPhase.ValidPreview ||
    phase === DragPhase.InvalidPreview
  );
};

interface SlotPanArgs {
  slot: number;
  v: SlotDragValues;
  shared: DragShared;
  settings: DragSettings;
  onLanded: (slot: number, row: number, col: number) => void;
  onReturned: (slot: number, wasInvalid: boolean) => void;
  /** The slot's floating copy is no longer needed for a landing (a new drag took over). */
  onSlotFree: (slot: number) => void;
}

/** One pan gesture per tray slot. All per-frame work is worklets on shared values: no React state. */
function useSlotPan({ slot, v, shared, settings, onLanded, onReturned, onSlotFree }: SlotPanArgs) {
  return usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    onBegin: e => {
      'worklet';
      const g = shared.geometry.value;
      const s = g.slots[slot];
      // One drag at a time; nothing while paused, game over, locked, or for a used piece.
      if (!s || !s.present || !shared.enabled.value) return;
      if (shared.phase.value !== DragPhase.Idle || shared.activeSlot.value !== -1) return;
      // A landing bounce may still be running on this slot's floating copy. The board already shows
      // the placed piece, so the new drag simply takes over (pickUp stops the bounce); the floating
      // copy switches to the new tray piece and stays invisible until it matches (see FloatingBlock).
      if (v.floatOpacity.value !== 0) scheduleOnRN(onSlotFree, slot);
      shared.activeSlot.value = slot;
      shared.hiddenKeys.value = withKey(shared.hiddenKeys.value, slot, s.pieceKey);
      shared.phase.value = DragPhase.PickingUp;
      v.fingerX.value = s.originX + e.x;
      v.fingerY.value = s.originY + e.y;
      pickUp(v, shared, settings.anim, shared.motion.value);
    },
    onUpdate: e => {
      'worklet';
      if (shared.activeSlot.value !== slot || !isActive(shared.phase.value)) return;
      const s = shared.geometry.value.slots[slot];
      if (!s) return;
      v.fingerX.value = s.originX + e.x;
      v.fingerY.value = s.originY + e.y;
      shared.phase.value = updatePreview(v, shared, slot, settings);
    },
    onDeactivate: e => {
      'worklet';
      if (shared.activeSlot.value !== slot) return;
      const phase = shared.phase.value;
      if (!isActive(phase)) return;
      const motion = shared.motion.value;
      if (!e.canceled && phase === DragPhase.ValidPreview) {
        shared.phase.value = DragPhase.Placing;
        snapToCell(v, settings.anim, motion, () => {
          'worklet';
          scheduleOnRN(onLanded, slot, v.snapRow.value, v.snapCol.value);
        });
      } else {
        shared.phase.value = DragPhase.Returning;
        const wasInvalid = phase === DragPhase.InvalidPreview;
        returnToTray(v, shared, settings.anim, shared.geometry.value.cell, motion, () => {
          'worklet';
          scheduleOnRN(onReturned, slot, wasInvalid);
        });
      }
    },
    onFinalize: () => {
      'worklet';
      // Never activated (a plain tap) or cancelled by the system: send the piece home.
      if (shared.activeSlot.value !== slot || !isActive(shared.phase.value)) return;
      shared.phase.value = DragPhase.Returning;
      returnToTray(v, shared, settings.anim, shared.geometry.value.cell, shared.motion.value, () => {
        'worklet';
        scheduleOnRN(onReturned, slot, false);
      });
    },
  });
}

export interface UseBlockDragArgs {
  geometry: DragGeometry;
  /** Game accepts moves (engine phase is ready). */
  enabled: boolean;
  motionEnabled: boolean;
  /** Runs the authoritative engine move. */
  place: (slot: number, row: number, col: number) => MoveResult;
  /** Called after each haptic-worthy event; the caller decides whether haptics are enabled. */
  haptic?: (kind: 'land' | 'invalid') => void;
  /** Called when a slot's floating piece has been hidden (safe moment to swap its shape). */
  onSlotIdle?: (slot: number) => void;
  /** Slots whose floating copy is still finishing a landing (JS thread only). Owned by the caller. */
  landing: { current: boolean[] };
  dragConfig?: Partial<DragConfig>;
  animationConfig?: Partial<AnimationConfig>;
}

/**
 * The drag controller. Owns the shared values and the gesture lifecycle
 * (Idle -> PickingUp -> Dragging/Valid/Invalid -> Placing | Returning -> Clearing -> Idle),
 * and commits placements through the engine via `place`.
 */
export function useBlockDrag(args: UseBlockDragArgs) {
  const { geometry, enabled, motionEnabled, place, haptic, onSlotIdle, landing } = args;

  const settings = useMemo<DragSettings>(
    () => ({ drag: createDragConfig(args.dragConfig), anim: createAnimationConfig(args.animationConfig) }),
    [args.dragConfig, args.animationConfig],
  );

  const phase = useSharedValue<number>(DragPhase.Idle);
  const activeSlot = useSharedValue(-1);
  const enabledSv = useSharedValue(enabled);
  const floatReady = useSharedValue(0);
  const hiddenKeys = useSharedValue<number[]>([-1, -1, -1]);
  const motion = useSharedValue(motionEnabled);
  const lineMask = useSharedValue(0);
  const lineAlpha = useSharedValue(0);
  const geometrySv = useSharedValue<DragGeometry>(EMPTY_GEOMETRY);
  const tablesSv = useSharedValue<PlacementTable[]>([]);
  const shared = useMemo<DragShared>(
    () => ({ phase, activeSlot, enabled: enabledSv, floatReady, hiddenKeys, motion, lineMask, lineAlpha, geometry: geometrySv, tables: tablesSv }),
    [phase, activeSlot, enabledSv, floatReady, hiddenKeys, motion, lineMask, lineAlpha, geometrySv, tablesSv],
  );

  // TRAY_SIZE is 3; hooks must be called a fixed number of times, so the slots are explicit.
  const v0 = useSlotValues();
  const v1 = useSlotValues();
  const v2 = useSlotValues();
  const slots = useMemo<SlotDragValues[]>(() => [v0, v1, v2], [v0, v1, v2]);

  useEffect(() => {
    geometrySv.value = geometry;
  }, [geometry, geometrySv]);
  useEffect(() => {
    motion.value = motionEnabled;
  }, [motionEnabled, motion]);

  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const placeRef = useRef(place);
  placeRef.current = place;
  const hapticRef = useRef(haptic);
  hapticRef.current = haptic;
  const idleRef = useRef(onSlotIdle);
  idleRef.current = onSlotIdle;
  // A plain function (not the ref object) is what worklets capture.
  const notifyIdle = useCallback((slot: number) => {
    landing.current[slot] = false;
    idleRef.current?.(slot);
  }, [landing]);

  /** Reveal the tray piece, drop the floating piece, unlock input. */
  const endDrag = useCallback(
    (slot: number) => {
      const v = slots[slot];
      // The tray piece reappears first and the floating copy (identical, at the same spot) leaves a
      // moment later, so the two canvases never show a frame with neither piece.
      hiddenKeys.value = withKey(hiddenKeys.value, slot, -1);
      activeSlot.value = -1;
      phase.value = DragPhase.Idle;
      setTimeout(() => {
        if (v && activeSlot.value !== slot) v.floatOpacity.value = 0;
        notifyIdle(slot);
      }, 60);
    },
    [slots, activeSlot, phase, hiddenKeys, notifyIdle],
  );

  const onReturned = useCallback(
    (slot: number, wasInvalid: boolean) => {
      if (wasInvalid) hapticRef.current?.('invalid');
      endDrag(slot);
    },
    [endDrag],
  );

  /** The piece has landed on the board: run the authoritative engine move. */
  const onLanded = useCallback(
    (slot: number, row: number, col: number) => {
      const v = slots[slot];
      if (!v) return;
      if (phase.value !== DragPhase.Placing || activeSlot.value !== slot) return; // never double-place
      const result = placeRef.current(slot, row, col);
      if (!result.ok) {
        // The engine is the authority: if it refuses, the piece goes back untouched.
        phase.value = DragPhase.Returning;
        returnToTray(v, shared, settings.anim, geometry.cell, motion.value, () => {
          'worklet';
          scheduleOnRN(onReturned, slot, true);
        });
        return;
      }
      shared.floatReady.value = 0; // the tray changed: block pickups until the floating copies catch up
      hapticRef.current?.('land');
      // The placed piece stays hidden in the tray by its key (see `hiddenKeys`), so a late redraw of
      // the tray can never show it again, and the slot is free for a new piece straight away.
      activeSlot.value = -1;
      landing.current[slot] = true;
      if (result.linesCleared > 0) {
        shared.lineMask.value = encodeLines(result.clearedRows, result.clearedCols);
        animateTo(shared.lineAlpha, 1, 0, true);
        animateTo(shared.lineAlpha, 0, settings.anim.clearLockMs, motion.value);
      } else {
        animateTo(shared.lineAlpha, 0, settings.anim.previewFadeMs, motion.value);
      }
      landBounce(v, settings.anim, motion.value, () => {
        'worklet';
        v.floatOpacity.value = 0;
        scheduleOnRN(notifyIdle, slot);
      });
      if (result.gameOver) {
        phase.value = DragPhase.GameOver;
      } else if (result.linesCleared > 0 && settings.anim.clearLockMs > 0) {
        phase.value = DragPhase.Clearing;
        if (clearTimer.current) clearTimeout(clearTimer.current);
        clearTimer.current = setTimeout(() => {
          clearTimer.current = null;
          if (phase.value === DragPhase.Clearing) phase.value = DragPhase.Idle;
        }, settings.anim.clearLockMs);
      } else {
        phase.value = DragPhase.Idle;
      }
    },
    [slots, phase, activeSlot, shared, settings, geometry.cell, motion, onReturned, notifyIdle, landing],
  );

  const pan0 = useSlotPan({ slot: 0, v: v0, shared, settings, onLanded, onReturned, onSlotFree: notifyIdle });
  const pan1 = useSlotPan({ slot: 1, v: v1, shared, settings, onLanded, onReturned, onSlotFree: notifyIdle });
  const pan2 = useSlotPan({ slot: 2, v: v2, shared, settings, onLanded, onReturned, onSlotFree: notifyIdle });
  const gestures = useMemo(() => [pan0, pan1, pan2], [pan0, pan1, pan2]);

  /** Sends an in-flight piece back to the tray (pause, app background, unmount). */
  const cancelDrag = useCallback(() => {
    const slot = activeSlot.value;
    if (slot < 0 || !isActive(phase.value)) return;
    const v = slots[slot];
    if (!v) return;
    phase.value = DragPhase.Returning;
    returnToTray(v, shared, settings.anim, geometry.cell, motion.value, () => {
      'worklet';
      scheduleOnRN(onReturned, slot, false);
    });
  }, [activeSlot, phase, slots, shared, settings, geometry.cell, motion, onReturned]);

  /** Hard reset: stops every animation and returns to Idle. Used for a new game and on unmount. */
  const resetDrag = useCallback(() => {
    if (clearTimer.current) {
      clearTimeout(clearTimer.current);
      clearTimer.current = null;
    }
    for (const v of slots) resetSlotValues(v);
    lineMask.value = 0;
    lineAlpha.value = 0;
    hiddenKeys.value = [-1, -1, -1];
    activeSlot.value = -1;
    phase.value = DragPhase.Idle;
  }, [slots, lineMask, lineAlpha, activeSlot, hiddenKeys, phase]);

  useEffect(() => {
    enabledSv.value = enabled;
    if (!enabled) cancelDrag();
    else if (phase.value === DragPhase.GameOver) resetDrag();
  }, [enabled, enabledSv, cancelDrag, resetDrag, phase]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') cancelDrag();
    });
    return () => sub.remove();
  }, [cancelDrag]);

  useEffect(() => resetDrag, [resetDrag]);

  return { shared, slots, gestures, cancelDrag, resetDrag };
}

