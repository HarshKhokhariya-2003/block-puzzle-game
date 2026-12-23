import type { Difficulty } from '../engine/config';
import type { Shape } from '../shapes/types';

export type GameMode = 'classic' | 'daily' | 'timed' | 'challenge' | 'custom';

export type GamePhase =
  | 'ready'
  | 'dragging'
  | 'placing'
  | 'clearing'
  | 'generating'
  | 'paused'
  | 'gameOver';

/** null = empty; a number is the color index (0..7) of the block in that cell. */
export type Cell = number | null;

/** 8x8 grid indexed [row][col]. Treat as immutable: updates return a new board. */
export type Board = ReadonlyArray<ReadonlyArray<Cell>>;

export interface Position {
  readonly row: number;
  readonly col: number;
}

export interface ClearedCell extends Position {
  /** Color the block had before it was removed (for clear animations). */
  readonly color: number;
}

/** A shape in the tray together with its color. */
export interface Piece {
  readonly shape: Shape;
  readonly color: number;
}

/** One entry per tray slot; null once that piece has been placed. */
export type Tray = ReadonlyArray<Piece | null>;

export interface GameState {
  readonly mode: GameMode;
  readonly secondChanceUsed?: true;
  /** Generator preset for custom games; null for the classic generator. */
  readonly difficulty: Difficulty | null;
  readonly phase: GamePhase;
  readonly board: Board;
  readonly tray: Tray;
  readonly score: number;
  readonly combo: number;
  readonly maxCombo: number;
  readonly linesCleared: number;
  readonly blocksPlaced: number;
  readonly piecesPlaced: number;
  /** Number of successful moves so far; used to reject stale/duplicate moves. */
  readonly moveCount: number;
  /** Number of trays generated so far. */
  readonly trayCount: number;
  readonly seed: number;
  /** Internal state of the seeded RNG so a saved game continues identically. */
  readonly rngState: number;
  /** Most recent shape ids (newest last), used to reduce repetition. */
  readonly recentShapeIds: ReadonlyArray<string>;
}

export type MoveFailureReason =
  | 'game-over'
  | 'paused'
  | 'busy'
  | 'invalid-slot'
  | 'slot-empty'
  | 'stale-move'
  | 'out-of-bounds'
  | 'collision';

export interface ScoreBreakdown {
  /** Points for the placed cells. */
  readonly cellPoints: number;
  /** Line-clear bonus before the combo multiplier. */
  readonly lineBonus: number;
  readonly multiplier: number;
  /** cellPoints + lineBonus * multiplier */
  readonly total: number;
}

export interface ComboInfo {
  readonly before: number;
  readonly after: number;
  readonly multiplier: number;
  readonly increased: boolean;
  readonly reset: boolean;
}

export interface MoveSuccess {
  readonly ok: true;
  readonly state: GameState;
  readonly slot: number;
  readonly piece: Piece;
  readonly placedCells: ReadonlyArray<Position>;
  readonly clearedRows: ReadonlyArray<number>;
  readonly clearedCols: ReadonlyArray<number>;
  /** Unique cells removed (intersections appear once). */
  readonly clearedCells: ReadonlyArray<ClearedCell>;
  readonly linesCleared: number;
  readonly points: ScoreBreakdown;
  readonly combo: ComboInfo;
  /** The newly generated tray when the previous one was used up, else null. */
  readonly newTray: ReadonlyArray<Piece> | null;
  readonly gameOver: boolean;
}

export interface MoveFailure {
  readonly ok: false;
  /** The unchanged input state (same reference). */
  readonly state: GameState;
  readonly reason: MoveFailureReason;
}

export type MoveResult = MoveSuccess | MoveFailure;
