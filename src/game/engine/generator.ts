import type { Board, Piece } from '../types/game.types';
import type { Shape } from '../shapes/types';
import { SHAPES } from '../shapes/registry';
import { COLOR_COUNT, DEFAULT_GENERATOR, TRAY_SIZE, type GeneratorConfig } from './config';
import { occupancyRatio } from './board';
import { hasLegalPosition } from './placement';
import type { Rng } from './random';

export interface GeneratorInput {
  readonly board: Board;
  readonly score: number;
  readonly rng: Rng;
  /** Recently dealt shape ids (newest last). */
  readonly recentShapeIds: ReadonlyArray<string>;
  readonly config?: GeneratorConfig;
}

/** 0 (start of game) .. 1 (fully ramped), driven by score. */
export function difficultyFor(score: number, cfg: GeneratorConfig = DEFAULT_GENERATOR): number {
  return Math.max(0, Math.min(1, score / cfg.rampScore));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function pickWeighted<T>(items: ReadonlyArray<T>, weights: ReadonlyArray<number>, rng: Rng): T {
  let total = 0;
  for (const w of weights) total += w;
  if (!(total > 0)) return items[rng.int(items.length)] as T;
  let r = rng.next() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i] as number;
    if (r < 0) return items[i] as T;
  }
  return items[items.length - 1] as T;
}

/**
 * Deals exactly TRAY_SIZE pieces.
 * - Weighted by each shape's base weight, scaled by size category and difficulty (score).
 * - Shapes that fit nowhere on the current board are heavily down-weighted (not forbidden).
 * - Recently dealt and already-chosen shapes are down-weighted to reduce repetition.
 * - When the board is crowded, small shapes that fit are favoured.
 * - A tray is never three "large" shapes, and in the early game at least one piece is
 *   guaranteed to fit. Later the generator makes no such promise.
 */
export function generateTray(input: GeneratorInput): Piece[] {
  const { board, score, rng, recentShapeIds } = input;
  const cfg = input.config ?? DEFAULT_GENERATOR;
  const d = difficultyFor(score, cfg);
  const occupancy = occupancyRatio(board);
  const crowded = occupancy > cfg.crowdedOccupancy;
  const early = d < cfg.fairnessUntil;
  const fits = SHAPES.map(s => hasLegalPosition(board, s));
  const recent = new Set(recentShapeIds.slice(-cfg.recentWindow));
  const chosen: number[] = [];

  const weightOf = (i: number): number => {
    const s = SHAPES[i] as Shape;
    const [easy, hard] = cfg.sizeFactor[s.size];
    let w = s.weight * lerp(easy, hard, d);
    if (!fits[i]) w *= early ? cfg.noFitFactor * 0.25 : cfg.noFitFactor;
    else if (crowded && s.size === 'small') w *= 1 + (occupancy - cfg.crowdedOccupancy) * 4;
    if (recent.has(s.id)) w *= cfg.recentFactor;
    for (const c of chosen) if (c === i) w *= cfg.duplicateFactor;
    return w;
  };

  const draw = (allowed?: (i: number) => boolean): number => {
    const idx: number[] = [];
    const weights: number[] = [];
    for (let i = 0; i < SHAPES.length; i++) {
      if (allowed && !allowed(i)) continue;
      idx.push(i);
      weights.push(weightOf(i));
    }
    return pickWeighted(idx, weights, rng);
  };

  for (let k = 0; k < TRAY_SIZE; k++) chosen.push(draw());

  // Balance: never an all-large tray.
  if (chosen.every(i => (SHAPES[i] as Shape).size === 'large')) {
    chosen.pop();
    chosen.push(draw(i => (SHAPES[i] as Shape).size !== 'large'));
  }
  // Early-game fairness: make sure something can be placed.
  if (early && !chosen.some(i => fits[i]) && fits.some(Boolean)) {
    chosen.shift();
    chosen.unshift(draw(i => fits[i] === true));
  }

  return chosen.map(i => ({ shape: SHAPES[i] as Shape, color: rng.int(COLOR_COUNT) }));
}
