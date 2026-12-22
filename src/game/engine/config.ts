/** All tunable engine values live here; engine code contains no magic numbers. */

export const BOARD_SIZE = 8;
export const TRAY_SIZE = 3;
export const COLOR_COUNT = 8;

export interface ScoringConfig {
  /** Points per block cell placed. */
  cellPoints: number;
  /** Bonus by number of lines cleared in one placement; index = line count (0 unused). */
  lineBonus: readonly number[];
  /** For more lines than the table covers: last table value + extra per additional line. */
  extraLineBonus: number;
  /** Highest combo multiplier that can apply. */
  maxMultiplier: number;
}

export const DEFAULT_SCORING: ScoringConfig = {
  cellPoints: 1,
  lineBonus: [0, 10, 30, 60],
  extraLineBonus: 40,
  maxMultiplier: 10,
};

export interface GeneratorConfig {
  /** Score at which difficulty reaches its maximum (linear ramp from 0). */
  rampScore: number;
  /** Size-category weight factors at difficulty 0 and 1 (linear blend). */
  sizeFactor: Record<'small' | 'medium' | 'large', readonly [easy: number, hard: number]>;
  /** Weight factor for a shape that fits nowhere on the board. */
  noFitFactor: number;
  /** Weight factor for a shape seen in the recent history. */
  recentFactor: number;
  /** Weight factor for a shape already chosen in the current tray. */
  duplicateFactor: number;
  recentWindow: number;
  /** Below this difficulty the generator guarantees at least one piece fits. */
  fairnessUntil: number;
  /** Board occupancy above which small shapes that fit are favoured. */
  crowdedOccupancy: number;
}

export const DEFAULT_GENERATOR: GeneratorConfig = {
  rampScore: 2500,
  sizeFactor: { small: [1.5, 0.8], medium: [1, 1], large: [0.2, 1.3] },
  noFitFactor: 0.08,
  recentFactor: 0.3,
  duplicateFactor: 0.2,
  recentWindow: 6,
  fairnessUntil: 0.6,
  crowdedOccupancy: 0.5,
};

/** Length of a timed run, in milliseconds. */
export const TIMED_DURATION_MS = 120_000;

/** Board sizes a custom game may use. The classic game always uses BOARD_SIZE. */
export const MIN_BOARD_SIZE = 8;
export const MAX_BOARD_SIZE = 10;
export const DEFAULT_CUSTOM_BOARD_SIZE = 10;

export function isSupportedBoardSize(size: number): boolean {
  return Number.isInteger(size) && size >= MIN_BOARD_SIZE && size <= MAX_BOARD_SIZE;
}

export type Difficulty = 'easy' | 'medium' | 'hard';

/**
 * Block-generation presets for custom games. Only the generator changes: scoring is shared
 * with every mode. Easy favours small pieces and reaches its hardest weights later; hard favours
 * large pieces from the start and gives the generator less help.
 */
export const DIFFICULTY_GENERATORS: Readonly<Record<Difficulty, GeneratorConfig>> = {
  easy: {
    ...DEFAULT_GENERATOR,
    rampScore: 4000,
    fairnessUntil: 0.85,
    sizeFactor: { small: [2.2, 1.4], medium: [0.9, 0.9], large: [0.03, 0.5] },
  },
  medium: DEFAULT_GENERATOR,
  hard: {
    ...DEFAULT_GENERATOR,
    rampScore: 1500,
    fairnessUntil: 0.3,
    sizeFactor: { small: [1.0, 0.35], medium: [1, 1], large: [0.5, 2.0] },
  },
};
