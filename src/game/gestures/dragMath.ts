/* eslint-disable no-bitwise -- masks are split into 20-bit halves so 32-bit operators stay exact */
/**
 * Pure drag maths: finger -> floating piece -> snapped grid anchor, plus the per-piece
 * placement tables used for validation and line prediction. No React, no Reanimated, so it is
 * unit-testable and safe to call from the UI thread (functions are worklets).
 *
 * The preview uses the engine's placement validation and precomputes line masks without mutating the board.
 *
 * Board size is a parameter (default: classic 8x8). Line masks hold one bit per row and one per
 * column, so a 20x20 board needs 40 bits. JavaScript bitwise operators only handle 32 bits, so the
 * masks use exact arithmetic on numbers instead (exact up to 2^53).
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

/**
 * Snaps a fractional (row, col) to a grid anchor for a piece of `rows` x `cols` cells on a
 * square board of `size` x `size` cells.
 */
export function snapAnchor(
  fRow: number,
  fCol: number,
  prevRow: number,
  prevCol: number,
  rows: number,
  cols: number,
  cfg: Pick<DragConfig, 'hysteresis' | 'edgeTolerance'>,
  size: number = BOARD_SIZE,
): SnapResult {
  'worklet';
  const r = snapAxis(fRow, prevRow, size - rows, cfg.hysteresis, cfg.edgeTolerance);
  const c = snapAxis(fCol, prevCol, size - cols, cfg.hysteresis, cfg.edgeTolerance);
  return { row: r.anchor, col: c.anchor, inside: r.inside && c.inside };
}

/** Index of a grid cell in a placement table of a `size` x `size` board. */
export const tableIndex = (row: number, col: number, size: number = BOARD_SIZE): number => {
  'worklet';
  return row * size + col;
};

// ---- exact bit helpers (plain numbers, not 32-bit ints) ----------------------------------------

/** 2^20: masks are split here so each half fits a 32-bit operator. Covers 20 rows + 20 columns. */
const HALF = 1048576;

/** Bitwise OR for masks up to 2^40, computed on the two 20-bit halves. */
export const orMask = (a: number, b: number): number => {
  'worklet';
  const hi = Math.floor(a / HALF) | Math.floor(b / HALF);
  const lo = (a % HALF) | (b % HALF);
  return hi * HALF + lo;
};

/** Mask with only bit `i` set. */
export const bitOf = (i: number): number => {
  'worklet';
  return 2 ** i;
};

export const hasBit = (mask: number, i: number): boolean => {
  'worklet';
  return Math.floor(mask / 2 ** i) % 2 === 1;
};

// -------------------------------------------------------------------------------------------------

/** Rows in bits 0..size-1, columns in bits size..2*size-1. */
export const encodeLines = (
  rows: ReadonlyArray<number>,
  cols: ReadonlyArray<number>,
  size: number = BOARD_SIZE,
): number => {
  let m = 0;
  for (const r of rows) m = orMask(m, bitOf(r));
  for (const c of cols) m = orMask(m, bitOf(size + c));
  return m;
};

export const decodeLineMask = (
  mask: number,
  size: number = BOARD_SIZE,
): { rows: number[]; cols: number[] } => {
  const rows: number[] = [];
  const cols: number[] = [];
  for (let i = 0; i < size; i++) {
    if (hasBit(mask, i)) rows.push(i);
    if (hasBit(mask, size + i)) cols.push(i);
  }
  return { rows, cols };
};

interface OpenCells {
  /** Empty cells per row. */
  readonly rows: Uint8Array;
  /** Empty cells per column. */
  readonly cols: Uint8Array;
  /** Mask of lines that are already complete. */
  readonly existing: number;
  readonly size: number;
}

function countOpenCells(board: Board): OpenCells {
  const size = board.length;
  const rows = new Uint8Array(size);
  const cols = new Uint8Array(size);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (board[row]?.[col] === null) {
        rows[row]!++;
        cols[col]!++;
      }
    }
  }
  let existing = 0;
  for (let i = 0; i < size; i++) {
    if (rows[i] === 0) existing = orMask(existing, bitOf(i));
    if (cols[i] === 0) existing = orMask(existing, bitOf(size + i));
  }
  return { rows, cols, existing, size };
}

function lineMasks(open: Uint8Array, fill: Uint8Array, offset: number, size: number): Float64Array {
  const masks = new Float64Array(size - fill.length + 1);
  for (let anchor = 0; anchor < masks.length; anchor++) {
    for (let i = 0; i < fill.length; i++) {
      if (open[anchor + i] === fill[i]) masks[anchor] = orMask(masks[anchor]!, bitOf(anchor + i + offset));
    }
  }
  return masks;
}

/**
 * Validity + completed-line mask for every anchor. Once the engine confirms a position is free,
 * a line clears exactly when that shape supplies the number of empty cells in the line.
 */
function buildTable(board: Board, piece: Piece | null, open: OpenCells): PlacementTable {
  const size = open.size;
  const table = new Array<number>(size * size).fill(-1);
  if (!piece) return table;
  const { shape } = piece;
  const fillRows = new Uint8Array(shape.height);
  const fillCols = new Uint8Array(shape.width);
  for (const [row, col] of shape.cells) {
    fillRows[row]!++;
    fillCols[col]!++;
  }
  const rowMasks = lineMasks(open.rows, fillRows, 0, size);
  const colMasks = lineMasks(open.cols, fillCols, size, size);
  for (let row = 0; row <= size - shape.height; row++) {
    for (let col = 0; col <= size - shape.width; col++) {
      if (checkPlacement(board, shape, row, col) !== 'ok') continue;
      table[row * size + col] = orMask(orMask(open.existing, rowMasks[row]!), colMasks[col]!);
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
