import type { Board, Cell, Position } from '../types/game.types';
import { BOARD_SIZE } from './config';

/** Empty square board. `size` defaults to the classic 8x8 board. */
export function createEmptyBoard(size: number = BOARD_SIZE): Board {
  return Array.from({ length: size }, () => Array<Cell>(size).fill(null));
}

export function isInBounds(row: number, col: number, size: number = BOARD_SIZE): boolean {
  return Number.isInteger(row) && Number.isInteger(col) && row >= 0 && col >= 0 && row < size && col < size;
}

export function getCell(board: Board, row: number, col: number): Cell {
  if (!isInBounds(row, col, board.length)) return null;
  return board[row]?.[col] ?? null;
}

export function isCellEmpty(board: Board, row: number, col: number): boolean {
  return isInBounds(row, col, board.length) && getCell(board, row, col) === null;
}

export function countOccupied(board: Board): number {
  let n = 0;
  for (const row of board) for (const cell of row) if (cell !== null) n++;
  return n;
}

export function occupancyRatio(board: Board): number {
  return countOccupied(board) / (board.length * board.length);
}

/** Returns a new board with `cells` set to `value`. Only touched rows are copied. */
export function withCells(board: Board, cells: ReadonlyArray<Position>, value: Cell): Board {
  const touched = new Map<number, Cell[]>();
  for (const { row, col } of cells) {
    let copy = touched.get(row);
    if (!copy) {
      copy = (board[row] as ReadonlyArray<Cell>).slice();
      touched.set(row, copy);
    }
    copy[col] = value;
  }
  return board.map((r, i) => touched.get(i) ?? r);
}

/**
 * Build a square board from rows of text: '.' empty, a digit 0-7 = that color, any other char = color 0.
 * The board size is the number of rows, so both the classic 8x8 and custom sizes can be written.
 */
export function boardFromRows(rows: readonly string[]): Board {
  const size = rows.length;
  return rows.map(line => {
    if (line.length !== size) throw new Error(`Expected ${size} columns: "${line}"`);
    return Array.from(line, ch => (ch === '.' ? null : /[0-7]/.test(ch) ? Number(ch) : 0));
  });
}
