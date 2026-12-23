import { create } from 'zustand';
import {
  createNewGame,
  engineConfigFor,
  executeMove,
  rewardSecondChance,
  pauseGame as enginePause,
  resumeGame as engineResume,
  TIMED_DURATION_MS,
  type Difficulty,
} from '../game/engine';
import { localDateKey } from '../game/daily';
import type { GameMode, GameState, MoveResult, MoveSuccess } from '../game/types/game.types';
import { captureGame, readSavedGame, writeSavedGame, type SavedGame } from '../services/persistence/savedGame';
import { useStatsStore } from './statsStore';
import { useDailyStore } from './dailyStore';

interface GameMeta {
  /** Highest of the saved best score and the current score. */
  bestScore: number;
  /** Epoch ms when the current game started (for play-time stats). */
  startedAt: number;
  /** Result of the most recent successful move; UI layers read this to drive animations. */
  lastMove: MoveSuccess | null;
  lastClear: MoveSuccess | null;
  /** First move that beats an established record in this run. */
  recordMove: number | null;
  /** True once this game's result has been written to statistics (prevents double counting). */
  recorded: boolean;
  newBest: boolean;
  /** Time left in a timed run, in ms. Null for every other mode. */
  timeLeftMs: number | null;
}

/** Optional settings for a new game. Omitted fields use the classic 8x8, no difficulty. */
export interface NewGameOptions {
  boardSize?: number;
  difficulty?: Difficulty | null;
}

interface GameActions {
  startNewGame: (mode?: GameMode, seed?: number, options?: NewGameOptions) => boolean;
  /** Runs the engine's move transaction. Returns the result so callers can react to it. */
  placeBlock: (slot: number, row: number, col: number, offerSecondChance?: boolean) => MoveResult;
  continueWithReward: (expectedSave: SavedGame) => boolean;
  finalizeGameOver: () => void;
  /** Counts down a timed run by `deltaMs`; the run ends when the time runs out. */
  tickTimed: (deltaMs: number) => void;
  resetGame: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  loadSavedGame: () => Promise<void>;
  continueSavedGame: () => boolean;
  saveProgress: () => void;
}

export type GameStore = GameState & GameMeta & GameActions & {
  savedGame: SavedGame | null;
  savedGameReady: boolean;
};

function randomSeed(): number {
  return Math.floor(Math.random() * 0x100000000);
}

function freshGame(mode: GameMode, seed: number, options: NewGameOptions = {}): GameState & GameMeta {
  const difficulty = options.difficulty ?? null;
  return {
    ...createNewGame(seed, mode, engineConfigFor(difficulty), options.boardSize, difficulty),
    secondChanceUsed: undefined,
    bestScore: useStatsStore.getState().bestScore,
    startedAt: Date.now(),
    lastMove: null,
    lastClear: null,
    recordMove: null,
    recorded: false,
    newBest: false,
    timeLeftMs: mode === 'timed' ? TIMED_DURATION_MS : null,
  };
}

/** Writes a finished game to statistics, and to today's result for the daily challenge. Call once per game. */
function recordFinishedGame(state: GameState, startedAt: number): void {
  useStatsStore.getState().recordGame({
    score: state.score,
    blocksPlaced: state.blocksPlaced,
    linesCleared: state.linesCleared,
    maxCombo: state.maxCombo,
    durationMs: Date.now() - startedAt,
  });
  if (state.mode === 'daily') useDailyStore.getState().recordResult({ score: state.score, lines: state.linesCleared });
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...freshGame('classic', randomSeed()),
  savedGame: null,
  savedGameReady: false,

  loadSavedGame: async () => {
    if (get().savedGameReady) return;
    const savedGame = await readSavedGame();
    if (!get().savedGameReady) set({ savedGame, savedGameReady: true });
  },

  startNewGame: (mode = 'classic', seed = randomSeed(), options) => {
    const daily = useDailyStore.getState();
    const today = localDateKey();
    if (mode === 'daily' && today in daily.results) return false;
    get().finalizeGameOver();
    const next = freshGame(mode, seed, options);
    if (mode === 'daily') daily.markStarted(today);
    const savedGame = captureGame(next, next.startedAt, null, next.timeLeftMs);
    set({ ...next, savedGame, savedGameReady: true });
    writeSavedGame(savedGame);
    return true;
  },

  continueSavedGame: () => {
    const saved = get().savedGame;
    if (!saved) return false;
    if (saved.state.mode === 'daily') {
      const today = localDateKey();
      const daily = useDailyStore.getState();
      if (daily.activeDate !== today || daily.results[today] !== null) return false;
    }
    set({
      ...saved.state,
      secondChanceUsed: saved.state.secondChanceUsed,
      startedAt: Date.now() - saved.elapsedMs,
      bestScore: Math.max(saved.state.score, useStatsStore.getState().bestScore),
      recordMove: saved.recordMove,
      timeLeftMs: saved.timeLeftMs,
      lastMove: null,
      lastClear: null,
      recorded: false,
      newBest: saved.state.phase === 'gameOver' && saved.state.score > useStatsStore.getState().bestScore,
    });
    return true;
  },

  saveProgress: () => {
    const current = get();
    if (!current.savedGame || (current.phase !== 'ready' && current.phase !== 'paused')) return;
    const savedGame = captureGame(current, current.startedAt, current.recordMove, current.timeLeftMs);
    set({ savedGame });
    writeSavedGame(savedGame);
  },

  placeBlock: (slot, row, col, offerSecondChance = false) => {
    const current = get();
    const result = executeMove(current, slot, row, col, current.moveCount);
    if (!result.ok) return result;
    const { state } = result;
    const savedBest = useStatsStore.getState().bestScore;
    const previousBest = Math.max(current.bestScore, savedBest);
    const recordMove = current.recordMove ?? (savedBest > 0 && state.score > previousBest ? state.moveCount : null);
    const pendingReward = offerSecondChance && state.phase === 'gameOver'
      && state.mode === 'classic' && !state.secondChanceUsed && state.board.some(cells => cells.includes(null));
    const savedGame = state.phase === 'gameOver' && !pendingReward
      ? null : captureGame(state, current.startedAt, recordMove, current.timeLeftMs);
    set({
      ...state,
      savedGame,
      newBest: state.phase === 'gameOver' && state.score > savedBest,
      bestScore: Math.max(previousBest, state.score),
      recordMove,
      lastMove: result,
      lastClear: result.linesCleared > 0 ? result : current.lastClear,
    });
    writeSavedGame(savedGame);
    if (state.phase === 'gameOver' && !pendingReward && !current.recorded) {
      recordFinishedGame(state, current.startedAt);
      set({ recorded: true });
    }
    return result;
  },

  continueWithReward: expectedSave => {
    const current = get();
    if (current.recorded || current.savedGame !== expectedSave || expectedSave.state.phase !== 'gameOver') return false;
    const next = rewardSecondChance(current);
    if (!next) return false;
    const savedGame = captureGame(next, current.startedAt, current.recordMove);
    set({ ...next, savedGame, newBest: false, lastMove: null, lastClear: null });
    writeSavedGame(savedGame);
    return true;
  },

  finalizeGameOver: () => {
    const { savedGame } = get();
    if (!savedGame || savedGame.state.phase !== 'gameOver') return;
    set({ recorded: true, savedGame: null });
    recordFinishedGame(savedGame.state, Date.now() - savedGame.elapsedMs);
    writeSavedGame(null);
  },

  tickTimed: deltaMs => {
    const s = get();
    // The clock runs through the short animation phases too; it only stops when paused or finished.
    if (!Number.isFinite(deltaMs) || deltaMs <= 0 || s.timeLeftMs === null || s.phase === 'paused' || s.phase === 'gameOver') return;
    const left = Math.max(0, Math.round(s.timeLeftMs - deltaMs));
    if (left > 0) {
      set({ timeLeftMs: left });
      return;
    }
    // Time is up: the run ends where it stands and no more moves are accepted.
    const finished: GameState = { ...s, phase: 'gameOver' };
    set({
      timeLeftMs: 0,
      phase: 'gameOver',
      savedGame: null,
      newBest: s.score > useStatsStore.getState().bestScore,
      bestScore: Math.max(s.bestScore, s.score),
    });
    writeSavedGame(null);
    if (!s.recorded) {
      recordFinishedGame(finished, s.startedAt);
      set({ recorded: true });
    }
  },

  // A restart keeps the same mode, board size and difficulty, with a fresh seed.
  // The daily challenge is one attempt per day, so it cannot be restarted.
  resetGame: () => {
    const { mode, board, difficulty } = get();
    if (mode === 'daily') return;
    get().startNewGame(mode, randomSeed(), { boardSize: board.length, difficulty });
  },
  pauseGame: () => {
    set(enginePause(get()));
    get().saveProgress();
  },
  resumeGame: () => set(engineResume(get())),
}));
