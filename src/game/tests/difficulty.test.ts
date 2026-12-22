import { createEmptyBoard } from '../engine/board';
import { COLOR_COUNT, DIFFICULTY_GENERATORS, DEFAULT_GENERATOR, TRAY_SIZE, type Difficulty } from '../engine/config';
import { createNewGame, engineConfigFor, executeMove } from '../engine/gameEngine';
import { generateTray } from '../engine/generator';
import { createRng } from '../engine/random';
import { SHAPES } from '../shapes/registry';
import type { Shape } from '../shapes/types';

type Category = Shape['size'];

/** Deals `trays` full trays from an empty board of the given size and counts piece categories. */
function distribution(difficulty: Difficulty, boardSize: number, trays: number) {
  const counts: Record<Category, number> = { small: 0, medium: 0, large: 0 };
  const board = createEmptyBoard(boardSize);
  for (let i = 0; i < trays; i++) {
    const rng = createRng(1000 + i);
    const tray = generateTray({
      board,
      score: 0,
      rng,
      recentShapeIds: [],
      config: DIFFICULTY_GENERATORS[difficulty],
    });
    for (const piece of tray) counts[piece.shape.size]++;
  }
  const total = trays * TRAY_SIZE;
  return {
    small: counts.small / total,
    medium: counts.medium / total,
    large: counts.large / total,
  };
}

describe('difficulty presets', () => {
  it('are defined for all three difficulties and differ from each other', () => {
    expect(DIFFICULTY_GENERATORS.easy).not.toEqual(DIFFICULTY_GENERATORS.medium);
    expect(DIFFICULTY_GENERATORS.hard).not.toEqual(DIFFICULTY_GENERATORS.medium);
    expect(DIFFICULTY_GENERATORS.medium).toBe(DEFAULT_GENERATOR);
  });

  it('easy favours small pieces and hard favours large pieces, measured on dealt trays', () => {
    const easy = distribution('easy', 10, 1500);
    const medium = distribution('medium', 10, 1500);
    const hard = distribution('hard', 10, 1500);

    expect(easy.small).toBeGreaterThan(medium.small);
    expect(medium.small).toBeGreaterThan(hard.small);
    expect(easy.large).toBeLessThan(medium.large);
    expect(medium.large).toBeLessThan(hard.large);
  });

  it('the spread is large enough to feel different in play', () => {
    const easy = distribution('easy', 10, 1500);
    const medium = distribution('medium', 10, 1500);
    const hard = distribution('hard', 10, 1500);
    // Easy almost never deals large pieces; hard deals at least twice as many as medium.
    expect(easy.large).toBeLessThan(0.02);
    expect(hard.large).toBeGreaterThanOrEqual(medium.large * 2);
  });

  it('engineConfigFor keeps scoring identical across difficulties', () => {
    const easy = engineConfigFor('easy');
    const hard = engineConfigFor('hard');
    expect(easy.scoring).toEqual(hard.scoring);
    expect(easy.generator).toBe(DIFFICULTY_GENERATORS.easy);
    expect(engineConfigFor(null).generator).toBe(DEFAULT_GENERATOR);
  });
});

describe('difficulty generation validity', () => {
  it.each<[Difficulty, number]>([
    ['easy', 9],
    ['medium', 10],
    ['hard', 20],
    ['hard', 12],
  ])('%s on a %i board only deals valid pieces that fit the board size', (difficulty, size) => {
    const board = createEmptyBoard(size);
    for (let seed = 1; seed <= 200; seed++) {
      const tray = generateTray({
        board,
        score: 0,
        rng: createRng(seed),
        recentShapeIds: [],
        config: DIFFICULTY_GENERATORS[difficulty],
      });
      expect(tray).toHaveLength(TRAY_SIZE);
      for (const piece of tray) {
        expect(SHAPES).toContain(piece.shape);
        expect(piece.shape.width).toBeLessThanOrEqual(size);
        expect(piece.shape.height).toBeLessThanOrEqual(size);
        expect(piece.color).toBeGreaterThanOrEqual(0);
        expect(piece.color).toBeLessThan(COLOR_COUNT);
      }
    }
  });

  it('is deterministic for a seed at every difficulty', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const a = createNewGame(77, 'custom', engineConfigFor(difficulty), 10, difficulty);
      const b = createNewGame(77, 'custom', engineConfigFor(difficulty), 10, difficulty);
      expect(a.tray.map(p => p?.shape.id)).toEqual(b.tray.map(p => p?.shape.id));
      expect(a.difficulty).toBe(difficulty);
    }
  });
});

describe('difficulty is carried by the game state', () => {
  it('a restored game keeps its generator: moves use the state difficulty by default', () => {
    const state = createNewGame(5, 'custom', engineConfigFor('hard'), 10, 'hard');
    const slot = state.tray.findIndex(p => p !== null);
    const piece = state.tray[slot];
    expect(piece).toBeTruthy();
    // Place the first piece at the origin; the move must succeed without passing a config.
    const result = executeMove(state, slot, 0, 0);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.difficulty).toBe('hard');
  });

  it('classic games carry no difficulty', () => {
    expect(createNewGame(9).difficulty).toBeNull();
  });
});
