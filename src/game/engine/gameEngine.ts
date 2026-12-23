import type {
  GameMode,
  GameState,
  MoveFailureReason,
  MoveResult,
  Piece,
} from '../types/game.types';
import {
  BOARD_SIZE,
  DEFAULT_GENERATOR,
  DEFAULT_SCORING,
  DIFFICULTY_GENERATORS,
  TRAY_SIZE,
  type Difficulty,
  isSupportedBoardSize,
  type GeneratorConfig,
  type ScoringConfig,
} from './config';
import { createEmptyBoard } from './board';
import { placeShape } from './placement';
import { clearCompletedLines } from './lineClear';
import { scoreMove } from './scoring';
import { generateTray } from './generator';
import { canAnyPieceFit, isGameOver } from './gameOver';
import { requireShape } from '../shapes/registry';
import { createRng } from './random';

export interface EngineConfig {
  readonly scoring: ScoringConfig;
  readonly generator: GeneratorConfig;
}

export const DEFAULT_ENGINE_CONFIG: EngineConfig = { scoring: DEFAULT_SCORING, generator: DEFAULT_GENERATOR };

/** Engine config for a custom-game difficulty; null (classic) uses the default generator. */
export function engineConfigFor(difficulty: Difficulty | null): EngineConfig {
  return difficulty ? { scoring: DEFAULT_SCORING, generator: DIFFICULTY_GENERATORS[difficulty] } : DEFAULT_ENGINE_CONFIG;
}

function appendRecent(recent: ReadonlyArray<string>, tray: ReadonlyArray<Piece>, window: number): string[] {
  return [...recent, ...tray.map(p => p.shape.id)].slice(-window);
}

/** Refresh a blocked Classic tray once, preserving the board and score. */
export function rewardSecondChance(state: GameState): GameState | null {
  if (state.mode !== 'classic' || state.phase !== 'gameOver' || state.secondChanceUsed
    || !state.board.some(row => row.includes(null))) return null;
  const rng = createRng(state.rngState);
  const config = engineConfigFor(state.difficulty).generator;
  const tray = generateTray({ board: state.board, score: state.score, rng, recentShapeIds: state.recentShapeIds, config });
  if (!canAnyPieceFit(state.board, tray)) tray[0] = { shape: requireShape('dot_0'), color: tray[0]!.color };
  return {
    ...state, tray, phase: 'ready', secondChanceUsed: true, combo: 0,
    trayCount: state.trayCount + 1, rngState: rng.state(),
    recentShapeIds: appendRecent(state.recentShapeIds, tray, config.recentWindow),
  };
}

/**
 * Starts a fresh game: empty board, first tray dealt, score 0. Deterministic for a given seed.
 * `boardSize` defaults to the classic 8x8; custom games pass 9..20. `difficulty` is stored on the
 * state so a restored game keeps the same generator; pass `engineConfigFor(difficulty)` as `config`.
 */
export function createNewGame(
  seed: number,
  mode: GameMode = 'classic',
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
  boardSize: number = BOARD_SIZE,
  difficulty: Difficulty | null = null,
): GameState {
  if (boardSize !== BOARD_SIZE && !isSupportedBoardSize(boardSize)) {
    throw new Error(`Unsupported board size: ${boardSize}`);
  }
  const rng = createRng(seed);
  const board = createEmptyBoard(boardSize);
  const tray = generateTray({ board, score: 0, rng, recentShapeIds: [], config: config.generator });
  return {
    mode,
    difficulty,
    phase: 'ready',
    board,
    tray,
    score: 0,
    combo: 0,
    maxCombo: 0,
    linesCleared: 0,
    blocksPlaced: 0,
    piecesPlaced: 0,
    moveCount: 0,
    trayCount: 1,
    seed,
    rngState: rng.state(),
    recentShapeIds: appendRecent([], tray, config.generator.recentWindow),
  };
}

function fail(state: GameState, reason: MoveFailureReason): MoveResult {
  return { ok: false, state, reason };
}

/**
 * The single authoritative move transaction.
 *
 * Validates, places the piece, clears every completed row/column at once (no gravity),
 * scores with the combo multiplier, refills the tray when all three pieces are used, and
 * checks for game over. Pure: an invalid move returns the *same* state object untouched.
 *
 * @param expectedMoveCount optional guard; if given and different from state.moveCount the
 *   move is rejected as stale. Prevents a duplicate gesture from applying twice.
 */
export function executeMove(
  state: GameState,
  slot: number,
  row: number,
  col: number,
  expectedMoveCount?: number,
  config: EngineConfig = engineConfigFor(state.difficulty),
): MoveResult {
  if (state.phase === 'gameOver') return fail(state, 'game-over');
  if (state.phase === 'paused') return fail(state, 'paused');
  if (state.phase !== 'ready' && state.phase !== 'dragging') return fail(state, 'busy');
  if (expectedMoveCount !== undefined && expectedMoveCount !== state.moveCount) {
    return fail(state, 'stale-move');
  }
  if (!Number.isInteger(slot) || slot < 0 || slot >= TRAY_SIZE) return fail(state, 'invalid-slot');
  const piece = state.tray[slot];
  if (!piece) return fail(state, 'slot-empty');

  const placed = placeShape(state.board, piece.shape, row, col, piece.color);
  if (!placed.ok) return fail(state, placed.reason);

  const cleared = clearCompletedLines(placed.board);
  const { points, combo } = scoreMove(piece.shape.blockCount, cleared.lineCount, state.combo, config.scoring);
  const score = state.score + points.total;

  let tray: GameState['tray'] = state.tray.map((p, i) => (i === slot ? null : p));
  let newTray: Piece[] | null = null;
  let rngState = state.rngState;
  let recentShapeIds = state.recentShapeIds;
  let trayCount = state.trayCount;
  if (tray.every(p => p === null)) {
    const rng = createRng(state.rngState);
    newTray = generateTray({
      board: cleared.board,
      score,
      rng,
      recentShapeIds: state.recentShapeIds,
      config: config.generator,
    });
    tray = newTray;
    rngState = rng.state();
    recentShapeIds = appendRecent(state.recentShapeIds, newTray, config.generator.recentWindow);
    trayCount += 1;
  }

  const gameOver = isGameOver(cleared.board, tray);
  const next: GameState = {
    ...state,
    phase: gameOver ? 'gameOver' : 'ready',
    board: cleared.board,
    tray,
    score,
    combo: combo.after,
    maxCombo: Math.max(state.maxCombo, combo.after),
    linesCleared: state.linesCleared + cleared.lineCount,
    blocksPlaced: state.blocksPlaced + piece.shape.blockCount,
    piecesPlaced: state.piecesPlaced + 1,
    moveCount: state.moveCount + 1,
    trayCount,
    rngState,
    recentShapeIds,
  };

  return {
    ok: true,
    state: next,
    slot,
    piece,
    placedCells: placed.cells,
    clearedRows: cleared.clearedRows,
    clearedCols: cleared.clearedCols,
    clearedCells: cleared.clearedCells,
    linesCleared: cleared.lineCount,
    points,
    combo,
    newTray,
    gameOver,
  };
}

/** Pause only from an idle state; any other phase is returned unchanged. */
export function pauseGame(state: GameState): GameState {
  return state.phase === 'ready' || state.phase === 'dragging' ? { ...state, phase: 'paused' } : state;
}

export function resumeGame(state: GameState): GameState {
  return state.phase === 'paused' ? { ...state, phase: 'ready' } : state;
}
