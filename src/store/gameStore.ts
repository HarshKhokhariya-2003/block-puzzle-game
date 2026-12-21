import { create } from 'zustand';
import { createNewGame, executeMove, pauseGame as enginePause, resumeGame as engineResume } from '../game/engine';
import type { GameMode, GameState, MoveResult } from '../game/types/game.types';
import { useStatsStore } from './statsStore';

interface GameMeta {
  /** Highest of the saved best score and the current score. */
  bestScore: number;
  /** Epoch ms when the current game started (for play-time stats). */
  startedAt: number;
  /** Result of the most recent successful move; UI layers read this to drive animations. */
  lastMove: MoveResult | null;
  /** True once this game's result has been written to statistics (prevents double counting). */
  recorded: boolean;
}

interface GameActions {
  startNewGame: (mode?: GameMode, seed?: number) => void;
  /** Runs the engine's move transaction. Returns the result so callers can react to it. */
  placeBlock: (slot: number, row: number, col: number) => MoveResult;
  resetGame: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
}

export type GameStore = GameState & GameMeta & GameActions;

function randomSeed(): number {
  return Math.floor(Math.random() * 0x100000000);
}

function freshGame(mode: GameMode, seed: number): GameState & GameMeta {
  return {
    ...createNewGame(seed, mode),
    bestScore: useStatsStore.getState().bestScore,
    startedAt: Date.now(),
    lastMove: null,
    recorded: false,
  };
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...freshGame('classic', randomSeed()),

  startNewGame: (mode = 'classic', seed = randomSeed()) => set(freshGame(mode, seed)),

  placeBlock: (slot, row, col) => {
    const current = get();
    const result = executeMove(current, slot, row, col, current.moveCount);
    if (!result.ok) return result;
    const { state } = result;
    set({
      ...state,
      bestScore: Math.max(current.bestScore, state.score),
      lastMove: result,
    });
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

  resetGame: () => set(freshGame(get().mode, randomSeed())),
  pauseGame: () => set(enginePause(get())),
  resumeGame: () => set(engineResume(get())),
}));
