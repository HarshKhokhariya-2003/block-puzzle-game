/* eslint-disable no-bitwise -- line masks are packed into one number so they can live in a shared value */
/**
 * Pure drag maths: finger -> floating piece -> snapped grid anchor, plus the per-piece
 * placement tables used for validation and line prediction. No React, no Reanimated, so it is
 * unit-testable and safe to call from the UI thread (functions are worklets).
 *
 * Game rules are NOT re-implemented here: legality and completed lines come from the engine
 * (`checkPlacement`, `placeShape`, `findCompleteLines`) when a table is built.
 */
import { BOARD_SIZE } from '../engine/config';
import { checkPlacement, placeShape } from '../engine/placement';
import { findCompleteLines } from '../engine/lineClear';
import type { Board, Piece } from '../types/game.types';
import type { DragConfig } from './dragConfig';
import type { PlacementTable, SnapResult } from './drag.types';

const clampN = (v: number, lo: number, hi: number) => {
  'worklet';
  return Math.max(lo, Math.min(hi, v));
};

/** Gap between the bottom of the floating piece and the finger. */
export function computeLift(cell: number, cfg: Pick<DragConfig, 'liftCells' | 'minLiftPx'>): number {
  'worklet';
  return Math.max(cfg.minLiftPx, cell * cfg.liftCells);
}

/**
 * Center of the floating piece for a finger position: horizontally centered on the finger,
 * with the piece's bottom edge `lift` above it. Taller pieces therefore grow upward and never
 * hide under the finger, and every piece keeps the same clearance.
 */
export function floatingCenter(
  fingerX: number,
  fingerY: number,
  rows: number,
  cell: number,
  lift: number,
): { x: number; y: number } {
  'worklet';
  return { x: fingerX, y: fingerY - lift - (rows * cell) / 2 };
}

/**
 * Snaps one axis. `f` is the fractional anchor, `prev` the previously snapped anchor (or -100 when
 * none). The anchor only changes once the piece is clearly closer to another cell (hysteresis).
 * Returns the anchor and whether it is on the board; when the piece is at most `tolerance` cells
 * past the edge the anchor is pulled onto the nearest edge anchor, farther out it is reported outside.
 */
export function snapAxis(
  f: number,
  prev: number,
  max: number,
  hysteresis: number,
  tolerance: number,
): { anchor: number; inside: boolean } {
  'worklet';
  let a = Math.round(f);
  if (prev >= 0 && prev <= max && Math.abs(f - prev) < 0.5 + hysteresis) a = prev;
  const clamped = clampN(a, 0, max) + 0; // + 0 turns -0 into 0
  if (Math.abs(f - clamped) <= tolerance) return { anchor: clamped, inside: true };
  return { anchor: a, inside: false };
}

/** Snaps a fractional (row, col) to a grid anchor for a piece of `rows` x `cols` cells. */
export function snapAnchor(
  fRow: number,
  fCol: number,
  prevRow: number,
  prevCol: number,
  rows: number,
  cols: number,
  cfg: Pick<DragConfig, 'hysteresis' | 'edgeTolerance'>,
): SnapResult {
  'worklet';
  const r = snapAxis(fRow, prevRow, BOARD_SIZE - rows, cfg.hysteresis, cfg.edgeTolerance);
  const c = snapAxis(fCol, prevCol, BOARD_SIZE - cols, cfg.hysteresis, cfg.edgeTolerance);
  return { row: r.anchor, col: c.anchor, inside: r.inside && c.inside };
}

export const tableIndex = (row: number, col: number): number => {
  'worklet';
  return row * BOARD_SIZE + col;
};

/** Rows in bits 0..7, columns in bits 8..15. */
export const encodeLines = (rows: ReadonlyArray<number>, cols: ReadonlyArray<number>): number => {
  let m = 0;
  for (const r of rows) m |= 1 << r;
  for (const c of cols) m |= 1 << (BOARD_SIZE + c);
  return m;
};

export const decodeLineMask = (mask: number): { rows: number[]; cols: number[] } => {
  const rows: number[] = [];
  const cols: number[] = [];
  for (let i = 0; i < BOARD_SIZE; i++) {
    if (mask & (1 << i)) rows.push(i);
    if (mask & (1 << (BOARD_SIZE + i))) cols.push(i);
  }
  return { rows, cols };
};

const NO_TABLE: PlacementTable = new Array<number>(BOARD_SIZE * BOARD_SIZE).fill(-1);

/**
 * Validity + completed-line mask for every anchor of a piece on the current board. Computed with
 * the engine once per move (not per frame); the gesture then does O(1) lookups on the UI thread.
 */
export function buildPlacementTable(board: Board, piece: Piece | null): PlacementTable {
  if (!piece) return NO_TABLE;
  const { shape } = piece;
  const table = new Array<number>(BOARD_SIZE * BOARD_SIZE).fill(-1);
  for (let row = 0; row <= BOARD_SIZE - shape.height; row++) {
    for (let col = 0; col <= BOARD_SIZE - shape.width; col++) {
      if (checkPlacement(board, shape, row, col) !== 'ok') continue;
      const placed = placeShape(board, shape, row, col, piece.color);
      if (!placed.ok) continue;
      const { rows, cols } = findCompleteLines(placed.board);
      table[row * BOARD_SIZE + col] = encodeLines(rows, cols);
    }
  }
  return table;
}

export function buildPlacementTables(board: Board, tray: ReadonlyArray<Piece | null>): PlacementTable[] {
  return tray.map(p => buildPlacementTable(board, p));
}
