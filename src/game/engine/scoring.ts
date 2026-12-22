import type { ComboInfo, ScoreBreakdown } from '../types/game.types';
import { DEFAULT_SCORING, type ScoringConfig } from './config';

/** Bonus for clearing `lines` lines in a single placement (before the combo multiplier). */
export function lineClearBonus(lines: number, cfg: ScoringConfig = DEFAULT_SCORING): number {
  if (lines <= 0) return 0;
  const table = cfg.lineBonus;
  const lastIndex = table.length - 1;
  if (lines <= lastIndex) return table[lines] ?? 0;
  return (table[lastIndex] ?? 0) + (lines - lastIndex) * cfg.extraLineBonus;
}

/** Multiplier for the n-th consecutive clearing placement (1 = first clear). */
export function comboMultiplier(combo: number, cfg: ScoringConfig = DEFAULT_SCORING): number {
  if (combo <= 0) return 1;
  return Math.min(combo, cfg.maxMultiplier);
}

export interface MoveScore {
  readonly points: ScoreBreakdown;
  readonly combo: ComboInfo;
}

/**
 * Scores one placement.
 * - Every placed cell scores `cellPoints`.
 * - If at least one line cleared, the combo counter goes up by the number of lines cleared
 *   (1 line, then 1 line, then 2 lines at once gives combo 1, 2, 4) and the line bonus is
 *   multiplied by the new combo value. If nothing cleared, the combo resets to 0.
 */
export function scoreMove(
  placedCellCount: number,
  linesCleared: number,
  comboBefore: number,
  cfg: ScoringConfig = DEFAULT_SCORING,
): MoveScore {
  const cellPoints = placedCellCount * cfg.cellPoints;
  const cleared = linesCleared > 0;
  const comboAfter = cleared ? comboBefore + linesCleared : 0;
  const multiplier = cleared ? comboMultiplier(comboAfter, cfg) : 1;
  const lineBonus = lineClearBonus(linesCleared, cfg);
  return {
    points: { cellPoints, lineBonus, multiplier, total: cellPoints + lineBonus * multiplier },
    combo: {
      before: comboBefore,
      after: comboAfter,
      multiplier,
      increased: cleared,
      reset: !cleared && comboBefore > 0,
    },
  };
}
