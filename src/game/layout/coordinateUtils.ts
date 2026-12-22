/**
 * Grid <-> pixel conversion. Grid coordinates (row, col) are the source of truth; pixels are
 * derived. Rendering and (in Phase 4) gesture hit-testing both go through here so the ghost
 * preview, placed blocks and finger position can never disagree.
 */
import { BOARD_SIZE } from '../engine/config';
import type { GameLayout } from './boardLayout';

type GridLayout = Pick<GameLayout, 'boardPadding' | 'cell' | 'blockGap' | 'blockSize'> & { gridCells?: number };

/** Top-left of the drawn block for a cell, in board-canvas pixels. */
export function cellOrigin(layout: GridLayout, row: number, col: number): { x: number; y: number } {
  return {
    x: layout.boardPadding + col * layout.cell + layout.blockGap / 2,
    y: layout.boardPadding + row * layout.cell + layout.blockGap / 2,
  };
}

/** Top-left of a cell's full pitch box (including the gap). */
export function gridToPixel(layout: GridLayout, row: number, col: number): { x: number; y: number } {
  return { x: layout.boardPadding + col * layout.cell, y: layout.boardPadding + row * layout.cell };
}

/** Which grid cell a board-canvas pixel falls in, or null if outside the grid. */
export function pixelToGrid(layout: GridLayout, x: number, y: number): { row: number; col: number } | null {
  const col = Math.floor((x - layout.boardPadding) / layout.cell);
  const row = Math.floor((y - layout.boardPadding) / layout.cell);
  const size = layout.gridCells ?? BOARD_SIZE;
  if (row < 0 || col < 0 || row >= size || col >= size) return null;
  return { row, col };
}

/**
 * Fractional grid anchor for a floating piece whose top-left corner is at (left, top) in the same
 * coordinate space as the board origin. 2.0 means exactly on row/col 2; 2.5 is halfway to 3.
 */
export function topLeftToGrid(
  layout: Pick<GameLayout, 'boardPadding' | 'cell'>,
  boardX: number,
  boardY: number,
  left: number,
  top: number,
): { row: number; col: number } {
  'worklet';
  return {
    col: (left - boardX - layout.boardPadding) / layout.cell,
    row: (top - boardY - layout.boardPadding) / layout.cell,
  };
}

/** Top-left (pitch box) of a grid anchor in the overlay/screen space the board origin is expressed in. */
export function gridToOverlay(
  layout: Pick<GameLayout, 'boardPadding' | 'cell'>,
  boardX: number,
  boardY: number,
  row: number,
  col: number,
): { x: number; y: number } {
  'worklet';
  return { x: boardX + layout.boardPadding + col * layout.cell, y: boardY + layout.boardPadding + row * layout.cell };
}

/** Converts a point local to a tray slot's touch area into overlay coordinates. */
export function slotLocalToOverlay(originX: number, originY: number, x: number, y: number): { x: number; y: number } {
  'worklet';
  return { x: originX + x, y: originY + y };
}
