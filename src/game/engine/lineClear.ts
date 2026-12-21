import type { Board, ClearedCell } from '../types/game.types';
import { BOARD_SIZE } from './config';
import { withCells } from './board';

export interface LineScan {
  readonly rows: number[];
  readonly cols: number[];
}

export function findCompleteLines(board: Board): LineScan {
  const rows: number[] = [];
  const cols: number[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    if ((board[r] as ReadonlyArray<unknown>).every(c => c !== null)) rows.push(r);
  }
  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if ((board[r] as ReadonlyArray<unknown>)[c] === null) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }
  return { rows, cols };
}

export interface ClearResult {
  readonly board: Board;
  readonly clearedRows: number[];
  readonly clearedCols: number[];
  /** Unique cells removed, with their previous color. Row/column intersections appear once. */
  readonly clearedCells: ClearedCell[];
  /** rows + cols completed by this placement. */
  readonly lineCount: number;
}

/**
 * Detects every completed row/column on the given board and clears them all at once.
 * Detection happens before any removal, so an intersecting row+column both count.
 * No gravity: untouched cells stay exactly where they are.
 */
export function clearCompletedLines(board: Board): ClearResult {
  const { rows, cols } = findCompleteLines(board);
  if (rows.length === 0 && cols.length === 0) {
    return { board, clearedRows: [], clearedCols: [], clearedCells: [], lineCount: 0 };
  }
  const seen = new Set<number>();
  const clearedCells: ClearedCell[] = [];
  const add = (row: number, col: number) => {
    const key = row * BOARD_SIZE + col;
    if (seen.has(key)) return;
    seen.add(key);
    clearedCells.push({ row, col, color: (board[row] as ReadonlyArray<number>)[col] as number });
  };
  for (const r of rows) for (let c = 0; c < BOARD_SIZE; c++) add(r, c);
  for (const c of cols) for (let r = 0; r < BOARD_SIZE; r++) add(r, c);
  return {
    board: withCells(board, clearedCells, null),
    clearedRows: rows,
    clearedCols: cols,
    clearedCells,
    lineCount: rows.length + cols.length,
  };
}
