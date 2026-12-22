import type { Board, MoveSuccess, Position } from '../types/game.types';
import { BOARD_SIZE } from '../engine/config';

const celebrationTiers = [
  { message: 'Nice!', color: '#B5EAFF', intensity: 1 },
  { message: 'Great!', color: '#8BFFD3', intensity: 2 },
  { message: 'Amazing!', color: '#FFE296', intensity: 3 },
  { message: 'Awesome!', color: '#FFB681', intensity: 4 },
  { message: 'Fantastic!', color: '#FFC0E5', intensity: 5 },
  { message: 'Mega Combo!', color: '#DEBDFF', intensity: 6 },
  { message: 'Incredible!', color: '#B9CFFF', intensity: 7 },
  { message: 'Unbelievable!', color: '#FFF0A8', intensity: 8 },
] as const;

export const visualTiming = {
  clear: 520,
  lowClear: 350,
  staticClear: 210,
  reward: 980,
  record: 1350,
} as const;

export function celebrationFor(combo: number) {
  return celebrationTiers[Math.max(0, Math.min(celebrationTiers.length - 1, combo - 1))]!;
}

export function clearRewardTitle(streak: number): string {
  return streak > 1 ? `COMBO ${streak}` : 'COMBO';
}

export type AnimationEvent = 'BLOCK_PLACED' | 'LINE_CLEAR_STARTED' | 'COMBO_TRIGGERED' |
  'SCORE_UPDATED' | 'HIGH_SCORE_REACHED' | 'LINE_CLEAR_COMPLETED' | 'GAME_OVER';

interface MoveAnimation {
  move: MoveSuccess;
  events: readonly AnimationEvent[];
}

const ordinaryMoves = new WeakMap<MoveSuccess, MoveAnimation>();
const recordMoves = new WeakMap<MoveSuccess, MoveAnimation>();

export function describeMove(move: MoveSuccess, recordMove?: number | null): MoveAnimation {
  const clear = move.linesCleared > 0;
  const record = recordMove === move.state.moveCount;
  const plans = record ? recordMoves : ordinaryMoves;
  const existing = plans.get(move);
  if (existing) return existing;
  const events: AnimationEvent[] = ['BLOCK_PLACED'];
  if (clear) events.push('LINE_CLEAR_STARTED', 'COMBO_TRIGGERED');
  events.push('SCORE_UPDATED');
  if (record) events.push('HIGH_SCORE_REACHED');
  if (clear) events.push('LINE_CLEAR_COMPLETED');
  if (move.gameOver) events.push('GAME_OVER');
  const plan = { move, events };
  plans.set(move, plan);
  return plan;
}

export function resultsDelay(move: MoveSuccess | null, motion: boolean, lowEffects: boolean) {
  if (!move || !describeMove(move).events.includes('GAME_OVER')) return 0;
  if (!move.linesCleared) return motion ? 320 : 150;
  const clearDuration = !motion ? visualTiming.staticClear : lowEffects ? visualTiming.lowClear : visualTiming.clear;
  return clearDuration + 70;
}

/** Intersections use the first sweep to reach them and keep one visual cell. `size` is cells per side. */
export function sweepDistance(cell: Position, rows: readonly number[], cols: readonly number[], size: number = BOARD_SIZE) {
  const rowDistance = rows.includes(cell.row) ? cell.col : size;
  const colDistance = cols.includes(cell.col) ? cell.row : size;
  return Math.min(rowDistance, colDistance) / (size - 1);
}

/** Draw only cells that have stayed empty since this clear. A later piece owns its whole cell. */
export function exposedClearCells(clear: Pick<MoveSuccess, 'clearedCells'>, board: Board) {
  return clear.clearedCells.filter(({ row, col }) => board[row]?.[col] === null);
}
