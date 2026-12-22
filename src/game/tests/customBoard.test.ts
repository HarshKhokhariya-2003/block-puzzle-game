import { createEmptyBoard, countOccupied } from '../engine/board';
import { createNewGame, executeMove, DEFAULT_ENGINE_CONFIG } from '../engine/gameEngine';
import { clearCompletedLines, findCompleteLines } from '../engine/lineClear';
import { checkPlacement, getLegalPositions, hasLegalPosition } from '../engine/placement';
import { isSupportedBoardSize, MAX_BOARD_SIZE, MIN_BOARD_SIZE } from '../engine/config';
import {
  buildPlacementTable,
  decodeLineMask,
  encodeLines,
  hasBit,
  orMask,
  snapAnchor,
  tableIndex,
} from '../gestures/dragMath';
import { defaultDragConfig } from '../gestures/dragConfig';
import { computeGameLayout } from '../layout/boardLayout';
import { requireShape } from '../shapes/registry';
import type { Board, Cell } from '../types/game.types';
import { piece } from './helpers';

/** Square board of `size` cells per side, every cell filled with colour 1. */
function fullBoard(size: number): Cell[][] {
  return Array.from({ length: size }, () => Array<Cell>(size).fill(1));
}

describe('custom board sizes: initialization', () => {
  it.each([
    [9, 81],
    [10, 100],
    [12, 144],
    [15, 225],
    [20, 400],
  ])('%i x %i creates %i empty cells', (size, cells) => {
    const board = createEmptyBoard(size);
    expect(board).toHaveLength(size);
    expect(board.every(row => row.length === size)).toBe(true);
    expect(board.flat()).toHaveLength(cells);
    expect(countOccupied(board)).toBe(0);
  });

  it('accepts 8..10 and rejects values outside that range', () => {
    expect(MIN_BOARD_SIZE).toBe(8);
    expect(MAX_BOARD_SIZE).toBe(10);
    expect(isSupportedBoardSize(8)).toBe(true);
    expect(isSupportedBoardSize(10)).toBe(true);
    expect(isSupportedBoardSize(7)).toBe(false);
    expect(isSupportedBoardSize(11)).toBe(false);
    expect(isSupportedBoardSize(9.5)).toBe(false);
  });

  it('createNewGame builds a board of the requested size and rejects unsupported sizes', () => {
    const state = createNewGame(7, 'classic', DEFAULT_ENGINE_CONFIG, 10);
    expect(state.board).toHaveLength(10);
    expect(state.board.flat()).toHaveLength(100);
    expect(() => createNewGame(7, 'classic', DEFAULT_ENGINE_CONFIG, 7)).toThrow('Unsupported board size: 7');
    expect(() => createNewGame(7, 'classic', DEFAULT_ENGINE_CONFIG, 11)).toThrow('Unsupported board size: 11');
  });

  it('the classic game still starts as 8x8 by default', () => {
    const state = createNewGame(7);
    expect(state.board).toHaveLength(8);
    expect(state.board.flat()).toHaveLength(64);
  });
});

describe('custom board sizes: placement', () => {
  it('places at the far corner of a 20x20 board and rejects one past the edge', () => {
    const board = createEmptyBoard(20);
    const dot = requireShape('dot_0');
    expect(checkPlacement(board, dot, 19, 19)).toBe('ok');
    expect(checkPlacement(board, dot, 20, 0)).toBe('out-of-bounds');
  });

  it('rejects a 2x2 that would cross the edge of a 9x9 board', () => {
    const board = createEmptyBoard(9);
    const square = requireShape('sq2_0');
    expect(checkPlacement(board, square, 8, 8)).toBe('out-of-bounds');
    expect(checkPlacement(board, square, 7, 7)).toBe('ok');
  });

  it('lists every legal anchor using the active board size', () => {
    const board = createEmptyBoard(12);
    const dot = requireShape('dot_0');
    expect(getLegalPositions(board, dot)).toHaveLength(144);
    expect(hasLegalPosition(board, dot)).toBe(true);
  });

  it('reports no legal position on a completely full custom board', () => {
    expect(hasLegalPosition(fullBoard(10) as Board, requireShape('dot_0'))).toBe(false);
  });
});

describe('custom board sizes: line clearing', () => {
  it('clears one full row on a 12x12 board and nothing else', () => {
    const board = createEmptyBoard(12).map((row, r) => (r === 5 ? row.map(() => 3 as const) : row));
    const scan = findCompleteLines(board);
    expect(scan.rows).toEqual([5]);
    expect(scan.cols).toEqual([]);
    const cleared = clearCompletedLines(board);
    expect(cleared.lineCount).toBe(1);
    expect(cleared.clearedCells).toHaveLength(12);
  });

  it('clears one full column on a 20x20 board and nothing else', () => {
    const board = createEmptyBoard(20).map(row => row.map((_, c) => (c === 19 ? 2 : null)));
    const cleared = clearCompletedLines(board);
    expect(cleared.clearedCols).toEqual([19]);
    expect(cleared.clearedRows).toEqual([]);
    expect(cleared.clearedCells).toHaveLength(20);
  });

  it('clears a row and a column that cross once, counting the shared cell once', () => {
    // Row 7 and column 7 are filled except the crossing cell; everything else is empty,
    // so no other line is close to complete. Filling (7, 7) completes both lines together.
    const board = createEmptyBoard(15).map((row, r) =>
      row.map((_, c) => (r === 7 && c === 7 ? 4 : r === 7 || c === 7 ? 1 : null)),
    );
    const cleared = clearCompletedLines(board as Board);
    expect(cleared.clearedRows).toEqual([7]);
    expect(cleared.clearedCols).toEqual([7]);
    expect(cleared.lineCount).toBe(2);
    expect(cleared.clearedCells).toHaveLength(29); // 15 + 15 - 1 shared
  });

  it('a 1x1 piece that completes a row on a 10x10 board scores and clears it', () => {
    const board = createEmptyBoard(10).map((row, r) => row.map((_, c) => (r === 0 && c !== 3 ? 1 : null)));
    const base = createNewGame(1, 'classic', DEFAULT_ENGINE_CONFIG, 10);
    const dot = piece('dot_0', 2);
    const state = { ...base, board: board as Board, tray: [dot, null, null] as const };
    const result = executeMove({ ...state, tray: [...state.tray] }, 0, 0, 3);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.linesCleared).toBe(1);
    expect(result.clearedRows).toEqual([0]);
    expect(result.state.board[0]!.every(cell => cell === null)).toBe(true);
  });
});

describe('custom board sizes: drag masks beyond 32 bits', () => {
  it('round-trips rows and columns on a 20x20 board', () => {
    const mask = encodeLines([0, 19], [5, 19], 20);
    expect(decodeLineMask(mask, 20)).toEqual({ rows: [0, 19], cols: [5, 19] });
  });

  it('bits above 31 are exact and do not wrap', () => {
    const high = orMask(0, 2 ** 35);
    expect(hasBit(high, 35)).toBe(true);
    expect(hasBit(high, 3)).toBe(false);
    expect(orMask(2 ** 35, 2 ** 35)).toBe(2 ** 35);
  });

  it('a preview table for a 20x20 board reports the column a dot would complete', () => {
    // Row 19 and column 19 are filled except (19, 19), and nothing else is filled, so a dot at
    // (19, 19) completes exactly those two lines.
    const board = createEmptyBoard(20).map((row, r) =>
      row.map((_, c) => (r === 19 && c === 19 ? null : r === 19 || c === 19 ? 1 : null)),
    );
    const table = buildPlacementTable(board as Board, piece('dot_0', 0));
    const mask = table[tableIndex(19, 19, 20)];
    expect(mask).toBeDefined();
    expect(mask).toBeGreaterThanOrEqual(0);
    const lines = decodeLineMask(mask!, 20);
    expect(lines.rows).toEqual([19]);
    expect(lines.cols).toEqual([19]);
    // (0, 0) is empty and far from any near-complete line: legal, but completes nothing.
    expect(table[tableIndex(0, 0, 20)]).toBe(0);
    // A cell already filled on row 19 is not a legal anchor.
    expect(table[tableIndex(19, 0, 20)]).toBe(-1);
  });

  it('snapping onto the last cell of a 20x20 board stays inside', () => {
    const snap = snapAnchor(19.2, 19.2, -100, -100, 1, 1, defaultDragConfig, 20);
    expect(snap).toEqual({ row: 19, col: 19, inside: true });
  });

  it('snapping defaults to the classic 8x8 board when no size is given', () => {
    const snap = snapAnchor(7, 7, -100, -100, 1, 1, defaultDragConfig);
    expect(snap.row).toBe(7);
    expect(snap.col).toBe(7);
  });
});

describe('custom board layout', () => {
  it('sizes cells from the active grid, so 20x20 cells are smaller than 9x9 cells', () => {
    const base = { width: 390, height: 844, insetTop: 40, insetBottom: 20 };
    const nine = computeGameLayout({ ...base, gridCells: 9 });
    const twenty = computeGameLayout({ ...base, gridCells: 20 });
    expect(nine.gridCells).toBe(9);
    expect(twenty.gridCells).toBe(20);
    expect(nine.cell).toBeGreaterThan(twenty.cell);
    expect(nine.boardSize).toBe(twenty.boardSize);
  });

  it('defaults to the classic 8 cells per side', () => {
    expect(computeGameLayout({ width: 390, height: 844, insetTop: 40, insetBottom: 20 }).gridCells).toBe(8);
  });
});
