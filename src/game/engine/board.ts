import type { Board, Cell, Position } from '../types/game.types';
import { BOARD_SIZE } from './config';

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () => Array<Cell>(BOARD_SIZE).fill(null));
}

export function isInBounds(row: number, col: number): boolean {
  return Number.isInteger(row) && Number.isInteger(col) && row >= 0 && col >= 0 && row < BOARD_SIZE && col < BOARD_SIZE;
}

export function getCell(board: Board, row: number, col: number): Cell {
  if (!isInBounds(row, col)) return null;
  return board[row]?.[col] ?? null;
}

export function isCellEmpty(board: Board, row: number, col: number): boolean {
  return isInBounds(row, col) && getCell(board, row, col) === null;
}

export function countOccupied(board: Board): number {
  let n = 0;
  for (const row of board) for (const cell of row) if (cell !== null) n++;
  return n;
}

export function occupancyRatio(board: Board): number {
  return countOccupied(board) / (BOARD_SIZE * BOARD_SIZE);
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

/** Build a board from rows of text: '.' empty, a digit 0-7 = that color, any other char = color 0. */
export function boardFromRows(rows: readonly string[]): Board {
  if (rows.length !== BOARD_SIZE) throw new Error(`Expected ${BOARD_SIZE} rows`);
  return rows.map(line => {
    if (line.length !== BOARD_SIZE) throw new Error(`Expected ${BOARD_SIZE} columns: "${line}"`);
    return Array.from(line, ch => (ch === '.' ? null : /[0-7]/.test(ch) ? Number(ch) : 0));
  });
}
