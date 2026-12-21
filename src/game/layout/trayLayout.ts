import { TRAY_SIZE } from '../engine/config';
import type { Shape } from '../shapes/types';
import { SLOT_FILL, type GameLayout } from './boardLayout';

export interface SlotRect {
  readonly slot: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Equal-width tray slots in tray-canvas pixel coordinates. */
export function computeTrayLayout(layout: Pick<GameLayout, 'slotWidth' | 'trayHeight'>): SlotRect[] {
  return Array.from({ length: TRAY_SIZE }, (_, slot) => ({
    slot,
    x: slot * layout.slotWidth,
    y: 0,
    width: layout.slotWidth,
    height: layout.trayHeight,
  }));
}

export interface ShapePlacement {
  /** Cell pitch to draw this shape at. */
  readonly cell: number;
  /** Top-left of the shape's bounding box. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Centers a shape in a slot. Uses `maxCell` for consistent sizing and only shrinks the
 * shape when it would not fit.
 */
export function fitShapeInSlot(shape: Pick<Shape, 'width' | 'height'>, slot: SlotRect, maxCell: number): ShapePlacement {
  const cell = Math.max(
    0,
    Math.min(maxCell, (slot.width * SLOT_FILL) / shape.width, (slot.height * SLOT_FILL) / shape.height),
  );
  const width = shape.width * cell;
  const height = shape.height * cell;
  return { cell, x: slot.x + (slot.width - width) / 2, y: slot.y + (slot.height - height) / 2, width, height };
}
