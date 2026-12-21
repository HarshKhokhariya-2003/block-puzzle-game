import { blockTokens } from '../../theme/gameTokens';
import type { Board } from '../types/game.types';
import { BOARD_SIZE } from '../engine/config';

/** Optional look overrides shared by every place a block is drawn. */
export interface BlockLook {
  /** Corner radius in px. Defaults to a share of the block size. */
  readonly radius?: number;
  /** Inner border width in px. Defaults to a share of the block size. */
  readonly borderWidth?: number;
  /** 0..1 strength of the gloss highlight. Default 1. */
  readonly highlight?: number;
  /** 0..1 strength of the soft drop shadow. Default 1. */
  readonly shadow?: number;
  /** Uniform scale around the block center. Default 1. */
  readonly scale?: number;
}

export interface BlockMetrics {
  readonly radius: number;
  readonly depth: number;
  readonly faceHeight: number;
  readonly borderWidth: number;
  readonly highlight: number;
  readonly shadow: number;
  readonly scale: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Resolves a size + look into the concrete numbers the renderer draws with. */
export function blockMetrics(size: number, look: BlockLook = {}): BlockMetrics {
  const depth = size * blockTokens.depthRatio;
  return {
    radius: look.radius ?? size * blockTokens.radiusRatio,
    depth,
    faceHeight: size - depth,
    borderWidth: look.borderWidth ?? size * blockTokens.borderRatio,
    highlight: clamp01(look.highlight ?? 1),
    shadow: clamp01(look.shadow ?? 1),
    scale: look.scale ?? 1,
  };
}

/** Look used in low-effects mode: no gloss, no shadow. */
export const SIMPLE_LOOK: BlockLook = { highlight: 0, shadow: 0 };

export interface OccupiedCell {
  readonly row: number;
  readonly col: number;
  readonly color: number;
}

/** Row-major list of occupied cells; the board renderer draws exactly these. */
export function occupiedCells(board: Board): OccupiedCell[] {
  const out: OccupiedCell[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    const r = board[row] as ReadonlyArray<number | null>;
    for (let col = 0; col < BOARD_SIZE; col++) {
      const color = r[col];
      if (color !== null && color !== undefined) out.push({ row, col, color });
    }
  }
  return out;
}
