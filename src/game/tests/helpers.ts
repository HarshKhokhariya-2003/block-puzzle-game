import { boardFromRows, createNewGame } from '../engine';
import { requireShape } from '../shapes/registry';
import type { Board, GameState, Piece } from '../types/game.types';

export const EMPTY_ROW = '........';

/**
 * 16 isolated holes, exactly two per row and per column, none orthogonally adjacent.
 * No line is complete and filling one hole never completes a line, but only 1x1 pieces fit.
 */
export const ISOLATED_HOLES: string[] = Array.from({ length: 8 }, (_, i) => {
  const cells = Array<string>(8).fill('1');
  cells[i] = '.';
  cells[(i + 4) % 8] = '.';
  return cells.join('');
});

export function emptyRows(): string[] {
  return Array.from({ length: 8 }, () => EMPTY_ROW);
}

/** Replaces one row of an 8-row picture. */
export function withRow(rows: string[], index: number, line: string): string[] {
  const copy = rows.slice();
  copy[index] = line;
  return copy;
}

export function piece(id: string, color = 0): Piece {
  return { shape: requireShape(id), color };
}

/** A ready game with a custom board and tray (null = used slot). */
export function makeState(board: Board | string[], tray: Array<Piece | null>, overrides: Partial<GameState> = {}): GameState {
  const base = createNewGame(12345);
  return {
    ...base,
    board: Array.isArray(board) && typeof board[0] === 'string' ? boardFromRows(board as string[]) : (board as Board),
    tray,
    ...overrides,
  };
}
