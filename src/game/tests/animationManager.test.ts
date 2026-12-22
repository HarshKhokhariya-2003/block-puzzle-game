import { celebrationFor, clearRewardTitle, describeMove, exposedClearCells, resultsDelay, sweepDistance } from '../animations/animationManager';
import { boardFromRows, createNewGame, executeMove } from '../engine';
import { buildParticles, particleLimits } from '../effects/particles';
import { requireShape } from '../shapes/registry';
import type { MoveSuccess } from '../types/game.types';
import { ISOLATED_HOLES } from './helpers';

const dot = { shape: requireShape('dot_0'), color: 1 };

function moveFor(rows: number[], cols: number[], combo = 0): MoveSuccess {
  const size = rows.length > 1 || cols.length > 1 ? 2 : 1;
  const board = boardFromRows(Array.from({ length: 8 }, (_row, row) =>
    Array.from({ length: 8 }, (_col, col) => (
      (row >= size || col >= size) && (rows.includes(row) || cols.includes(col)) ? '0' : '.'
    )).join('')));
  const piece = size === 2 ? { ...dot, shape: requireShape('sq2_0') } : dot;
  const result = executeMove({ ...createNewGame(34), board, combo, tray: [piece, dot, dot] }, 0, 0, 0);
  if (!result.ok) throw new Error('Expected legal demo move');
  return result;
}

describe('game animation orchestration', () => {
  it('counts consecutive clearing turns and suppresses the celebration when the streak breaks', () => {
    const first = moveFor([0], [0]);
    expect(first.linesCleared).toBe(2);
    expect(clearRewardTitle(first.combo.after)).toBe('COMBO 2');
    const board = boardFromRows(['.0000000', ...Array<string>(7).fill('........')]);
    const second = executeMove({ ...first.state, board }, 1, 0, 0);
    if (!second.ok) throw new Error('Expected legal second clear');
    expect(clearRewardTitle(second.combo.after)).toBe('COMBO 3');
    const broken = executeMove(second.state, 2, 1, 1);
    if (!broken.ok) throw new Error('Expected legal placement');
    expect(broken.combo.after).toBe(0);
    expect(describeMove(broken).events).not.toContain('COMBO_TRIGGERED');
    expect(clearRewardTitle(moveFor([], [0], broken.combo.after).combo.after)).toBe('COMBO');
  });
  it.each([
    [[0], [], 1, 8],
    [[], [0], 1, 8],
    [[0, 1], [], 2, 16],
    [[], [0, 1], 2, 16],
    [[0], [0], 2, 15],
    [[0, 1], [0, 1], 4, 28],
  ] as const)('holds one visual per cleared cell for rows %j and columns %j', (rows, cols, lines, cells) => {
    const move = moveFor([...rows], [...cols]);
    expect(move.linesCleared).toBe(lines);
    expect(exposedClearCells(move, move.state.board)).toHaveLength(cells);
    expect(new Set(move.clearedCells.map(cell => `${cell.row}:${cell.col}`)).size).toBe(cells);
  });

  it('creates one stable event plan for a committed move and keeps engine points and board intact', () => {
    const move = moveFor([0], [0], 1);
    const before = JSON.stringify(move);
    const plan = describeMove(move, move.state.moveCount);
    expect(describeMove(move, move.state.moveCount)).toBe(plan);
    expect(plan.events).toEqual([
      'BLOCK_PLACED', 'LINE_CLEAR_STARTED', 'COMBO_TRIGGERED', 'SCORE_UPDATED',
      'HIGH_SCORE_REACHED', 'LINE_CLEAR_COMPLETED',
    ]);
    expect(plan.move.points).toBe(move.points);
    expect(JSON.stringify(move)).toBe(before);
  });

  it('interrupts a prior cell visual when a rapid next move occupies it, even after an identical move count in a new run', () => {
    const clear = moveFor([0], []);
    const next = executeMove(clear.state, 1, 0, 0);
    if (!next.ok) throw new Error('Expected legal move after clear');
    expect(exposedClearCells(clear, next.state.board)).toHaveLength(7);
    expect(exposedClearCells(clear, next.state.board)).not.toContainEqual({ row: 0, col: 0, color: 1 });
    const newRun = moveFor([], []);
    expect(newRun.state.moveCount).toBe(clear.state.moveCount);
    expect(describeMove(newRun)).not.toBe(describeMove(clear));
    expect(describeMove(newRun).events).toEqual(['BLOCK_PLACED', 'SCORE_UPDATED']);
  });

  it('orders game over after the final score and emits no combo for a move that resets it', () => {
    const board = boardFromRows(ISOLATED_HOLES);
    const result = executeMove({
      ...createNewGame(42), board, combo: 4, tray: [dot, { ...dot, shape: requireShape('sq2_0') }, null],
    }, 0, 0, 0);
    if (!result.ok) throw new Error('Expected legal final move');
    expect(result.combo.reset).toBe(true);
    expect(describeMove(result).events).toEqual(['BLOCK_PLACED', 'SCORE_UPDATED', 'GAME_OVER']);
    expect(resultsDelay(result, false, false)).toBeLessThan(resultsDelay(result, true, false));
    const withClear = { ...moveFor([0], [0]), gameOver: true };
    expect(resultsDelay(withClear, false, false)).toBeLessThan(resultsDelay(withClear, true, true));
    expect(resultsDelay(withClear, true, true)).toBeLessThan(resultsDelay(withClear, true, false));
  });

  it('uses the first sweep at an intersection and caps the celebration tier and particle budget', () => {
    expect(sweepDistance({ row: 2, col: 5 }, [2], [5])).toBeCloseTo(2 / 7);
    expect(sweepDistance({ row: 3, col: 5 }, [], [5])).toBeCloseTo(3 / 7);
    expect(celebrationFor(1).message).toBe('Nice!');
    expect(celebrationFor(4).message).toBe('Awesome!');
    expect(celebrationFor(99).message).toBe('Unbelievable!');
    const origins = [{ x: 1, y: 2, color: 4 }, { x: 9, y: 7, color: 1, delay: 0.3 }];
    expect(buildParticles(origins, 100, particleLimits.low, 32)).toHaveLength(16);
    expect(buildParticles(origins, 100, particleLimits.normal, 32)).toHaveLength(64);
    expect(buildParticles(origins, 1, particleLimits.normal, 32)[0]?.sprite).toBe(12);
    expect(buildParticles([], 40, particleLimits.normal, 32)).toEqual([]);
  });
});
