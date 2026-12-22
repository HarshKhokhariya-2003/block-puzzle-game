import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { returnToTray, pickUp, animateTo, resetSlotValues } from '../animations/dragAnimations';
import { snapToCell } from '../animations/placementAnimations';
import { createAnimationConfig, type AnimationConfig } from '../animations/animationConfig';
import { createDragConfig, type DragConfig } from './dragConfig';
import { DragPhase, type DragGeometry, type DragShared, type DragSettings, type PlacementTable, type SlotDragValues } from './drag.types';
import { updatePreview } from './useDragPreview';
import type { MoveResult, MoveSuccess } from '../types/game.types';

const EMPTY_GEOMETRY: DragGeometry = { boardX: 0, boardY: 0, boardPadding: 0, boardSize: 8, cell: 1, lift: 0, slots: [] };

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
  // A fresh object every render would change every callback that depends on it (including the
  // unmount reset), so memoise on the shared values themselves.
  return useMemo(
    () => ({ fingerX, fingerY, pickup, grow, magnet, snapRow, snapCol, previewAlpha, previewValid, previewOn, shakeX }),
    [fingerX, fingerY, pickup, grow, magnet, snapRow, snapCol, previewAlpha, previewValid, previewOn, shakeX],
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
  onLanded: (slot: number, heldKey: number, row: number, col: number) => void;
  onReturned: (slot: number, wasInvalid: boolean) => void;
}

/** One pan gesture per tray slot. All per-frame work is worklets on shared values: no React state. */
function useSlotPan({ slot, v, shared, settings, onLanded, onReturned }: SlotPanArgs) {
  return usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    onActivate: e => {
      'worklet';
      const g = shared.geometry.value;
      const s = g.slots[slot];
      // One drag at a time; nothing while paused, game over, locked, or for a used piece.
      if (!s || !s.present || !shared.enabled.value || shared.hiddenKeys.value[slot] === s.pieceKey) return;
      if (shared.phase.value !== DragPhase.Idle || shared.activeSlot.value !== -1) return;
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
      if (!isActive(shared.phase.value)) return;
      const s = shared.geometry.value.slots[slot];
      if (s && !e.canceled) {
        v.fingerX.value = s.originX + e.x;
        v.fingerY.value = s.originY + e.y;
        shared.phase.value = updatePreview(v, shared, slot, settings);
      }
      const phase = shared.phase.value;
      const motion = shared.motion.value;
      if (!e.canceled && phase === DragPhase.ValidPreview) {
        shared.phase.value = DragPhase.Placing;
        const heldKey = shared.hiddenKeys.value[slot]!;
        snapToCell(v, settings.anim, motion, () => {
          'worklet';
          scheduleOnRN(onLanded, slot, heldKey, v.snapRow.value, v.snapCol.value);
        });
      } else {
        shared.phase.value = DragPhase.Returning;
        const wasInvalid = !e.canceled && phase === DragPhase.InvalidPreview;
        returnToTray(v, shared, settings.anim, shared.geometry.value.cell, motion, () => {
          'worklet';
          scheduleOnRN(onReturned, slot, wasInvalid);
        }, wasInvalid);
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
  tables: PlacementTable[];
  /** Game accepts moves (engine phase is ready). */
  enabled: boolean;
  motionEnabled: boolean;
  /** Runs the authoritative engine move. */
  place: (slot: number, row: number, col: number) => MoveResult;
  /** Reports committed moves and rejected drops for player feedback. */
  onDrop?: (result: MoveSuccess | 'invalid') => void;
  dragConfig?: Partial<DragConfig>;
  animationConfig?: Partial<AnimationConfig>;
}

/**
 * The drag controller. Owns the shared values and the gesture lifecycle
 * (Idle -> PickingUp -> Dragging/Valid/Invalid -> Placing | Returning -> Idle),
 * and commits placements through the engine via `place`.
 */
export function useBlockDrag(args: UseBlockDragArgs) {
  const { geometry, tables, enabled, motionEnabled, place, onDrop } = args;

  const settings = useMemo<DragSettings>(
    () => ({ drag: createDragConfig(args.dragConfig), anim: createAnimationConfig(args.animationConfig) }),
    [args.dragConfig, args.animationConfig],
  );

  const phase = useSharedValue<number>(DragPhase.Idle);
  const activeSlot = useSharedValue(-1);
  const enabledSv = useSharedValue(enabled);
  const hiddenKeys = useSharedValue<number[]>([-1, -1, -1]);
  const motion = useSharedValue(motionEnabled);
  const lineMask = useSharedValue(0);
  const lineAlpha = useSharedValue(0);
  const geometrySv = useSharedValue<DragGeometry>(EMPTY_GEOMETRY);
  const tablesSv = useSharedValue<PlacementTable[]>([]);
  const shared = useMemo<DragShared>(
    () => ({ phase, activeSlot, enabled: enabledSv, hiddenKeys, motion, lineMask, lineAlpha, geometry: geometrySv, tables: tablesSv }),
    [phase, activeSlot, enabledSv, hiddenKeys, motion, lineMask, lineAlpha, geometrySv, tablesSv],
  );

  // TRAY_SIZE is 3; hooks must be called a fixed number of times, so the slots are explicit.
  const v0 = useSlotValues();
  const v1 = useSlotValues();
  const v2 = useSlotValues();
  const slots = useMemo<SlotDragValues[]>(() => [v0, v1, v2], [v0, v1, v2]);

  useEffect(() => {
    motion.value = motionEnabled;
  }, [motionEnabled, motion]);

  const placeRef = useRef(place);
  placeRef.current = place;
  const onDropRef = useRef(onDrop);
  onDropRef.current = onDrop;

  /** Reveal the tray piece, drop the floating piece, unlock input. */
  const endDrag = useCallback(
    (slot: number) => {
      const v = slots[slot];
      scheduleOnUI(() => {
        'worklet';
        if (activeSlot.value !== slot || phase.value !== DragPhase.Returning) return;
        hiddenKeys.value = withKey(hiddenKeys.value, slot, -1);
        if (v) resetSlotValues(v);
        activeSlot.value = -1;
        phase.value = DragPhase.Idle;
      });
    },
    [slots, activeSlot, phase, hiddenKeys],
  );

  const onReturned = useCallback(
    (slot: number, wasInvalid: boolean) => {
      if (wasInvalid && enabledSv.value) onDropRef.current?.('invalid');
      endDrag(slot);
    },
    [enabledSv, endDrag],
  );

  /** The piece has landed on the board: run the authoritative engine move. */
  const onLanded = useCallback(
    (slot: number, heldKey: number, row: number, col: number) => {
      const v = slots[slot];
      if (!v) return;
      if (phase.value !== DragPhase.Placing || activeSlot.value !== slot || hiddenKeys.value[slot] !== heldKey) return;
      const result = placeRef.current(slot, row, col);
      if (!result.ok) {
        // The engine is the authority: if it refuses, the piece goes back untouched.
        phase.value = DragPhase.Returning;
        const wasInvalid = result.reason === 'collision' || result.reason === 'out-of-bounds';
        returnToTray(v, shared, settings.anim, geometry.cell, motion.value, () => {
          'worklet';
          scheduleOnRN(onReturned, slot, wasInvalid);
        }, wasInvalid);
        return;
      }
      onDropRef.current?.(result);
    },
    [slots, phase, activeSlot, hiddenKeys, shared, settings, geometry.cell, motion, onReturned],
  );

  /** The committed Skia scene now owns the piece, so the old drag values can be retired. */
  const onScenePresented = useCallback((placedSlot: number, pieceId: number, gameOver: boolean) => {
    const v = slots[placedSlot];
    scheduleOnUI(() => {
      'worklet';
      geometrySv.value = geometry;
      tablesSv.value = tables;
      if (!v || phase.value !== DragPhase.Placing || activeSlot.value !== placedSlot || hiddenKeys.value[placedSlot] !== pieceId) return;
      resetSlotValues(v);
      hiddenKeys.value = withKey(hiddenKeys.value, placedSlot, -1);
      animateTo(shared.lineAlpha, 0, settings.anim.previewFadeMs, motion.value);
      activeSlot.value = -1;
      phase.value = gameOver ? DragPhase.GameOver : DragPhase.Idle;
    });
  }, [slots, phase, activeSlot, hiddenKeys, shared, settings.anim.previewFadeMs, motion, geometry, tables, geometrySv, tablesSv]);

  const pan0 = useSlotPan({ slot: 0, v: v0, shared, settings, onLanded, onReturned });
  const pan1 = useSlotPan({ slot: 1, v: v1, shared, settings, onLanded, onReturned });
  const pan2 = useSlotPan({ slot: 2, v: v2, shared, settings, onLanded, onReturned });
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

  return { shared, slots, gestures, cancelDrag, resetDrag, onScenePresented };
}

