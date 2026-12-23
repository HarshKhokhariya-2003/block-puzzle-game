import { STORAGE_KEYS, STORAGE_VERSION } from '../../constants';
import { isGameOver } from '../../game/engine/gameOver';
import { BOARD_SIZE, COLOR_COUNT, TIMED_DURATION_MS, TRAY_SIZE, isSupportedBoardSize, type Difficulty } from '../../game/engine/config';
import { getShapeById } from '../../game/shapes/registry';
import type { GameMode, GameState, Piece } from '../../game/types/game.types';
import { zustandStorage } from './storage';

export interface SavedGame {
  state: GameState;
  elapsedMs: number;
  recordMove: number | null;
  /** Time left in a timed run, or null for other modes. Saves from before timed runs have none. */
  timeLeftMs: number | null;
}

const counters = ['score', 'combo', 'maxCombo', 'linesCleared', 'blocksPlaced',
  'piecesPlaced', 'moveCount', 'trayCount', 'seed', 'rngState'] as const;
const modes = new Set<GameMode>(['classic', 'daily', 'timed', 'challenge', 'custom']);
const difficulties = new Set<Difficulty>(['easy', 'medium', 'hard']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isColor(value: unknown): value is number {
  return isCount(value) && value < COLOR_COUNT;
}

function playableState(state: GameState): GameState {
  const { mode, difficulty, board, tray, score, combo, maxCombo, linesCleared, blocksPlaced, piecesPlaced,
    moveCount, trayCount, seed, rngState, recentShapeIds } = state;
  return { mode, difficulty, phase: state.phase === 'gameOver' ? 'gameOver' : 'ready',
    board, tray, score, combo, maxCombo, linesCleared, blocksPlaced,
    piecesPlaced, moveCount, trayCount, seed, rngState, recentShapeIds,
    ...(state.secondChanceUsed === true ? { secondChanceUsed: true as const } : {}) };
}

export function captureGame(
  state: GameState,
  startedAt: number,
  recordMove: number | null,
  timeLeftMs: number | null = null,
): SavedGame {
  return { state: playableState(state), elapsedMs: Math.max(0, Date.now() - startedAt), recordMove, timeLeftMs };
}

function decodeSave(raw: string): SavedGame | null {
  const data: unknown = JSON.parse(raw);
  if (!isRecord(data) || data.version !== STORAGE_VERSION || !isRecord(data.state)) return null;
  const state = data.state;
  if (!modes.has(state.mode as GameMode) || !counters.every(key => isCount(state[key]))) return null;
  // Saves written before custom games have no difficulty: those are classic games.
  const difficulty = (state.difficulty ?? null) as Difficulty | null;
  if (difficulty !== null && !difficulties.has(difficulty)) return null;
  // Classic 8x8, or a custom square board of 9..20 cells per side.
  const size = Array.isArray(state.board) ? state.board.length : 0;
  if (!Array.isArray(state.board) || !(size === BOARD_SIZE || isSupportedBoardSize(size)) || !state.board.every(row =>
    Array.isArray(row) && row.length === size && row.every(cell => cell === null || isColor(cell)),
  )) return null;
  if (!Array.isArray(state.tray) || state.tray.length !== TRAY_SIZE || !Array.isArray(state.recentShapeIds)
    || !state.recentShapeIds.every(id => typeof id === 'string' && getShapeById(id))) return null;

  const tray: (Piece | null)[] = [];
  for (const entry of state.tray) {
    if (entry === null) {
      tray.push(null);
      continue;
    }
    if (!isRecord(entry) || !isColor(entry.color) || typeof entry.shapeId !== 'string') return null;
    const shape = getShapeById(entry.shapeId);
    if (!shape) return null;
    tray.push({ shape, color: entry.color });
  }
  const timeLeftMs = data.timeLeftMs ?? null;
  if (timeLeftMs !== null && !isCount(timeLeftMs)) return null;
  if (state.mode === 'timed' && (timeLeftMs === null || timeLeftMs === 0 || timeLeftMs > TIMED_DURATION_MS)) return null;
  if (!tray.some(Boolean) || !isCount(data.elapsedMs) ||
      (data.recordMove !== null && (!isCount(data.recordMove) || data.recordMove > (state.moveCount as number)))) return null;
  const restored = playableState({ ...state, tray, difficulty } as unknown as GameState);
  const blocked = isGameOver(restored.board, tray);
  if (restored.phase === 'gameOver'
    ? !blocked || restored.mode !== 'classic' || restored.secondChanceUsed || !restored.board.some(row => row.includes(null))
    : blocked) return null;
  return { state: restored, elapsedMs: data.elapsedMs, recordMove: data.recordMove,
    timeLeftMs: state.mode === 'timed' ? timeLeftMs : null };
}

// Serialize writes so a previous move cannot overwrite a restart or a cleared game.
let writes = Promise.resolve();

export function writeSavedGame(game: SavedGame | null): void {
  const payload = game && JSON.stringify({
    ...game,
    version: STORAGE_VERSION,
    state: { ...game.state, tray: game.state.tray.map(piece => piece && { shapeId: piece.shape.id, color: piece.color }) },
  });
  writes = writes.catch(() => {}).then(async () => {
    if (payload === null) await zustandStorage.removeItem(STORAGE_KEYS.game);
    else await zustandStorage.setItem(STORAGE_KEYS.game, payload);
  });
}

export async function readSavedGame(): Promise<SavedGame | null> {
  try {
    await writes;
    const raw = await zustandStorage.getItem(STORAGE_KEYS.game);
    return raw ? decodeSave(raw) : null;
  } catch {
    return null;
  }
}
