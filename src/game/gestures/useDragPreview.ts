import { topLeftToGrid } from '../layout/coordinateUtils';
import { animateTo, hidePreview } from '../animations/dragAnimations';
import { DragPhase, type DragShared, type DragSettings, type SlotDragValues } from './drag.types';
import { floatingCenter, snapAnchor, tableIndex } from './dragMath';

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
  const snap = snapAnchor(f.row, f.col, v.snapRow.value, v.snapCol.value, s.rows, s.cols, settings.drag, g.boardSize);

  if (!snap.inside) {
    if (v.previewOn.value === 1) {
      hidePreview(v, shared, settings.anim, motion);
      v.magnet.value = 0;
    }
    return DragPhase.Dragging;
  }

  const code = shared.tables.value[slot]?.[tableIndex(snap.row, snap.col, g.boardSize)] ?? -1;
  const valid = code >= 0;
  const entering = v.previewOn.value !== 1;
  if (entering || snap.row !== v.snapRow.value || snap.col !== v.snapCol.value) {
    const { anim, drag } = settings;
    const previous = entering ? -1 : shared.tables.value[slot]?.[tableIndex(v.snapRow.value, v.snapCol.value, g.boardSize)] ?? -1;
    v.snapRow.value = snap.row;
    v.snapCol.value = snap.col;
    v.previewOn.value = 1;
    if (entering) animateTo(v.previewAlpha, 1, anim.previewFadeMs, motion);
    if (entering || valid !== (previous >= 0)) {
      animateTo(v.previewValid, valid ? 1 : 0, anim.previewFadeMs, motion);
      animateTo(v.magnet, valid ? drag.magnetStrength : 0, anim.previewFadeMs, motion);
    }
    const mask = valid ? code : 0;
    const hadLines = shared.lineMask.value !== 0;
    if (entering || hadLines !== (mask !== 0)) {
      animateTo(shared.lineAlpha, mask !== 0 ? 1 : 0, anim.lineFadeMs, motion);
    }
    if (shared.lineMask.value !== mask) shared.lineMask.value = mask;
  }
  return valid ? DragPhase.ValidPreview : DragPhase.InvalidPreview;
}
