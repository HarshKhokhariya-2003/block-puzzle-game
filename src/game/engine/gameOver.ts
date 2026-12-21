import type { Board, Tray } from '../types/game.types';
import { hasLegalPosition } from './placement';

/** True if at least one remaining tray piece has a legal position. */
export function canAnyPieceFit(board: Board, tray: Tray): boolean {
  for (const piece of tray) {
    if (piece && hasLegalPosition(board, piece.shape)) return true;
  }
  return false;
}

/**
 * Game over only when no remaining piece fits anywhere. An empty tray is not game over:
 * the engine generates the next tray first and checks that one.
 */
export function isGameOver(board: Board, tray: Tray): boolean {
  if (tray.every(p => p === null)) return false;
  return !canAnyPieceFit(board, tray);
}
