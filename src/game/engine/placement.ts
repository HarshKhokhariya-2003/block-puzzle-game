import type { Board, Position } from '../types/game.types';
import type { Shape } from '../shapes/types';
import { BOARD_SIZE } from './config';
import { withCells } from './board';

export type PlacementCheck = 'ok' | 'out-of-bounds' | 'collision';

/** Checks every occupied cell of `shape` anchored (top-left of its bounding box) at row/col. */
export function checkPlacement(board: Board, shape: Shape, row: number, col: number): PlacementCheck {
  if (!Number.isInteger(row) || !Number.isInteger(col)) return 'out-of-bounds';
  if (row < 0 || col < 0 || row + shape.height > BOARD_SIZE || col + shape.width > BOARD_SIZE) {
    return 'out-of-bounds';
  }
  for (const [dr, dc] of shape.cells) {
    if ((board[row + dr] as ReadonlyArray<unknown>)[col + dc] !== null) return 'collision';
  }
  return 'ok';
}

export function canPlace(board: Board, shape: Shape, row: number, col: number): boolean {
  return checkPlacement(board, shape, row, col) === 'ok';
}

/** All anchors where the shape fits. Scans only anchors that keep the bounding box in bounds. */
export function getLegalPositions(board: Board, shape: Shape): Position[] {
  const out: Position[] = [];
  const maxRow = BOARD_SIZE - shape.height;
  const maxCol = BOARD_SIZE - shape.width;
  for (let row = 0; row <= maxRow; row++) {
    for (let col = 0; col <= maxCol; col++) {
      if (canPlace(board, shape, row, col)) out.push({ row, col });
    }
  }
  return out;
}

/** Early-exit version of getLegalPositions; cheap enough to call per candidate shape. */
export function hasLegalPosition(board: Board, shape: Shape): boolean {
  const maxRow = BOARD_SIZE - shape.height;
  const maxCol = BOARD_SIZE - shape.width;
  for (let row = 0; row <= maxRow; row++) {
    for (let col = 0; col <= maxCol; col++) {
      if (canPlace(board, shape, row, col)) return true;
    }
  }
  return false;
}

export function shapeCellsAt(shape: Shape, row: number, col: number): Position[] {
  return shape.cells.map(([dr, dc]) => ({ row: row + dr, col: col + dc }));
}

export type PlaceResult =
  | { readonly ok: true; readonly board: Board; readonly cells: Position[] }
  | { readonly ok: false; readonly reason: 'out-of-bounds' | 'collision' };

/** Places a shape; an invalid placement returns a failure and never touches the board. */
export function placeShape(board: Board, shape: Shape, row: number, col: number, color: number): PlaceResult {
  const check = checkPlacement(board, shape, row, col);
  if (check !== 'ok') return { ok: false, reason: check };
  const cells = shapeCellsAt(shape, row, col);
  return { ok: true, board: withCells(board, cells, color), cells };
}
