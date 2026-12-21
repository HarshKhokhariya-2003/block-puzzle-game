import { useEffect, useMemo } from 'react';
import type { Board, Tray } from '../types/game.types';
import { topLeftToGrid } from '../layout/coordinateUtils';
import { animateTo, hidePreview } from '../animations/dragAnimations';
import { DragPhase, type DragShared, type DragSettings, type SlotDragValues } from './drag.types';
import { buildPlacementTables, floatingCenter, snapAnchor, tableIndex } from './dragMath';

/**
 * Keeps the per-piece placement tables on the UI thread in sync with the real board and tray.
 * Computed with the engine once per move (3 pieces x <= 64 anchors), never during a drag.
 */
export function usePlacementTables(board: Board, tray: Tray, shared: DragShared): void {
  const tables = useMemo(() => buildPlacementTables(board, tray), [board, tray]);
  useEffect(() => {
    shared.tables.value = tables;
  }, [tables, shared]);
}

/**
 * UI-thread: recomputes the snapped cell for the current finger position and updates the ghost
 * and line prediction. Table lookups only; it writes animated values only when the snapped cell
 * (or in-board status) changes. Returns the resulting drag phase.
 */
export function updatePreview(v: SlotDragValues, shared: DragShared, slot: number, settings: DragSettings): number {
  'worklet';
  const g = shared.geometry.value;
  const s = g.slots[slot];
  if (!s) return DragPhase.Dragging;
  const motion = shared.motion.value;

  const c = floatingCenter(v.fingerX.value, v.fingerY.value, s.rows, g.cell, g.lift);
  const f = topLeftToGrid(g, g.boardX, g.boardY, c.x - (s.cols * g.cell) / 2, c.y - (s.rows * g.cell) / 2);
  const snap = snapAnchor(f.row, f.col, v.snapRow.value, v.snapCol.value, s.rows, s.cols, settings.drag);

  if (!snap.inside) {
    if (v.previewOn.value === 1) {
      hidePreview(v, shared, settings.anim, motion);
      v.magnet.value = 0;
    }
    return DragPhase.Dragging;
  }

  const code = shared.tables.value[slot]?.[tableIndex(snap.row, snap.col)] ?? -1;
  const valid = code >= 0;
  const changed = v.previewOn.value !== 1 || snap.row !== v.snapRow.value || snap.col !== v.snapCol.value;
  if (changed) {
    const { anim, drag } = settings;
    v.snapRow.value = snap.row;
    v.snapCol.value = snap.col;
    v.previewOn.value = 1;
    shared.lineMask.value = valid ? code : 0;
    animateTo(v.previewAlpha, 1, anim.previewFadeMs, motion);
    animateTo(v.previewValid, valid ? 1 : 0, anim.previewFadeMs, motion);
    animateTo(v.magnet, valid ? drag.magnetStrength : 0, anim.previewFadeMs, motion);
    animateTo(shared.lineAlpha, valid && code > 0 ? 1 : 0, anim.lineFadeMs, motion);
  }
  return valid ? DragPhase.ValidPreview : DragPhase.InvalidPreview;
}
