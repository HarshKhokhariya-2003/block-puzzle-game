/* eslint-disable no-bitwise -- line masks are packed into one number so they can live in a shared value */
/**
 * Pure drag maths: finger -> floating piece -> snapped grid anchor, plus the per-piece
 * placement tables used for validation and line prediction. No React, no Reanimated, so it is
 * unit-testable and safe to call from the UI thread (functions are worklets).
 *
 * The preview uses the engine's placement validation and precomputes line masks without mutating the board.
 */
import { BOARD_SIZE } from '../engine/config';
import { checkPlacement } from '../engine/placement';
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

function countOpenCells(board: Board) {
  const rows = new Uint8Array(BOARD_SIZE);
  const cols = new Uint8Array(BOARD_SIZE);
  let existing = 0;
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row]?.[col] === null) {
        rows[row]!++;
        cols[col]!++;
      }
    }
  }
  for (let i = 0; i < BOARD_SIZE; i++) {
    if (rows[i] === 0) existing |= 1 << i;
    if (cols[i] === 0) existing |= 1 << (i + BOARD_SIZE);
  }
  return { rows, cols, existing };
}

function lineMasks(open: Uint8Array, fill: Uint8Array, offset: number) {
  const masks = new Uint16Array(BOARD_SIZE - fill.length + 1);
  for (let anchor = 0; anchor < masks.length; anchor++) {
    for (let i = 0; i < fill.length; i++) {
      if (open[anchor + i] === fill[i]) masks[anchor]! |= 1 << (anchor + i + offset);
    }
  }
  return masks;
}

/**
 * Validity + completed-line mask for every anchor. Once the engine confirms a position is free,
 * a line clears exactly when that shape supplies the number of empty cells in the line.
 */
function buildTable(board: Board, piece: Piece | null, open: ReturnType<typeof countOpenCells>): PlacementTable {
  if (!piece) return NO_TABLE;
  const { shape } = piece;
  const table = new Array<number>(BOARD_SIZE * BOARD_SIZE).fill(-1);
  const fillRows = new Uint8Array(shape.height);
  const fillCols = new Uint8Array(shape.width);
  for (const [row, col] of shape.cells) {
    fillRows[row]!++;
    fillCols[col]!++;
  }
  const rowMasks = lineMasks(open.rows, fillRows, 0);
  const colMasks = lineMasks(open.cols, fillCols, BOARD_SIZE);
  for (let row = 0; row <= BOARD_SIZE - shape.height; row++) {
    for (let col = 0; col <= BOARD_SIZE - shape.width; col++) {
      if (checkPlacement(board, shape, row, col) !== 'ok') continue;
      table[row * BOARD_SIZE + col] = open.existing | rowMasks[row]! | colMasks[col]!;
    }
  }
  return table;
}

export function buildPlacementTable(board: Board, piece: Piece | null): PlacementTable {
  return buildTable(board, piece, countOpenCells(board));
}

export function buildPlacementTables(board: Board, tray: ReadonlyArray<Piece | null>): PlacementTable[] {
  const open = countOpenCells(board);
  return tray.map(p => buildTable(board, p, open));
}
