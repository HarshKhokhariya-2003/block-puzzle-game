import { boardFromRows, createNewGame, executeMove } from './engine';
import { requireShape } from './shapes/registry';
import type { GameState, MoveResult } from './types/game.types';

export const tutorialTarget = { slot: 1, row: 5, col: 4 } as const;

export function createTutorialGame(): GameState {
  return {
    ...createNewGame(1),
    board: boardFromRows([
      '........', '........', '........', '........', '........', '0123.567', '........', '........',
    ]),
    tray: [null, { shape: requireShape('dot_0'), color: 4 }, null],
  };
}

export function placeTutorialBlock(state: GameState, slot: number, row: number, col: number): MoveResult {
  if (slot !== tutorialTarget.slot || row !== tutorialTarget.row || col !== tutorialTarget.col) {
    return { ok: false, state, reason: 'collision' };
  }
  return executeMove(state, slot, row, col);
}
