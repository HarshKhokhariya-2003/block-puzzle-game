import { create } from 'zustand';
import { createNewGame, executeMove, pauseGame as enginePause, resumeGame as engineResume } from '../game/engine';
import type { GameMode, GameState, MoveResult, MoveSuccess } from '../game/types/game.types';
import { captureGame, readSavedGame, writeSavedGame, type SavedGame } from '../services/persistence/savedGame';
import { useStatsStore } from './statsStore';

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
}

interface GameActions {
  startNewGame: (mode?: GameMode, seed?: number) => void;
  /** Runs the engine's move transaction. Returns the result so callers can react to it. */
  placeBlock: (slot: number, row: number, col: number) => MoveResult;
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

function freshGame(mode: GameMode, seed: number): GameState & GameMeta {
  return {
    ...createNewGame(seed, mode),
    bestScore: useStatsStore.getState().bestScore,
    startedAt: Date.now(),
    lastMove: null,
    lastClear: null,
    recordMove: null,
    recorded: false,
    newBest: false,
  };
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

  startNewGame: (mode = 'classic', seed = randomSeed()) => {
    const next = freshGame(mode, seed);
    const savedGame = captureGame(next, next.startedAt, null);
    set({ ...next, savedGame, savedGameReady: true });
    writeSavedGame(savedGame);
  },

  continueSavedGame: () => {
    const saved = get().savedGame;
    if (!saved) return false;
    set({
      ...saved.state,
      startedAt: Date.now() - saved.elapsedMs,
      bestScore: Math.max(saved.state.score, useStatsStore.getState().bestScore),
      recordMove: saved.recordMove,
      lastMove: null,
      lastClear: null,
      recorded: false,
      newBest: false,
    });
    return true;
  },

  saveProgress: () => {
    const current = get();
    if (!current.savedGame || (current.phase !== 'ready' && current.phase !== 'paused')) return;
    const savedGame = captureGame(current, current.startedAt, current.recordMove);
    set({ savedGame });
    writeSavedGame(savedGame);
  },

  placeBlock: (slot, row, col) => {
    const current = get();
    const result = executeMove(current, slot, row, col, current.moveCount);
    if (!result.ok) return result;
    const { state } = result;
    const savedBest = useStatsStore.getState().bestScore;
    const previousBest = Math.max(current.bestScore, savedBest);
    const recordMove = current.recordMove ?? (savedBest > 0 && state.score > previousBest ? state.moveCount : null);
    const savedGame = state.phase === 'gameOver' ? null : captureGame(state, current.startedAt, recordMove);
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
    if (state.phase === 'gameOver' && !current.recorded) {
      useStatsStore.getState().recordGame({
        score: state.score,
        blocksPlaced: state.blocksPlaced,
        linesCleared: state.linesCleared,
        maxCombo: state.maxCombo,
        durationMs: Date.now() - current.startedAt,
      });
      set({ recorded: true });
    }
    return result;
  },

  resetGame: () => get().startNewGame(get().mode),
  pauseGame: () => {
    set(enginePause(get()));
    get().saveProgress();
  },
  resumeGame: () => set(engineResume(get())),
}));
