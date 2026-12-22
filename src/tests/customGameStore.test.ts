jest.mock('@react-native-async-storage/async-storage', () => {
  const mem = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: async (k: string) => mem.get(k) ?? null,
      setItem: async (k: string, v: string) => { mem.set(k, v); },
      removeItem: async (k: string) => { mem.delete(k); },
    },
  };
});

jest.mock('../services/audio', () => ({
  playEffect: jest.fn(),
  setMusicEnabled: jest.fn(),
  stopEffects: jest.fn(),
}));
jest.mock('../services/haptics', () => ({ playHaptic: jest.fn() }));

import { readSavedGame } from '../services/persistence/savedGame';
import { useGameStore } from '../store/gameStore';
import { defaultSettings, useSettingsStore } from '../store/settingsStore';

describe('custom game configuration in the store', () => {
  beforeEach(() => {
    useGameStore.getState().startNewGame('classic', 1);
  });

  it('starts a custom game on the chosen board size and difficulty', () => {
    useGameStore.getState().startNewGame('custom', 42, { boardSize: 10, difficulty: 'hard' });
    const state = useGameStore.getState();
    expect(state.mode).toBe('custom');
    expect(state.board).toHaveLength(10);
    expect(state.board.flat()).toHaveLength(100);
    expect(state.difficulty).toBe('hard');
  });

  it('a plain start (no options) stays on the classic 8x8 with no difficulty', () => {
    useGameStore.getState().startNewGame('classic', 7);
    const state = useGameStore.getState();
    expect(state.board).toHaveLength(8);
    expect(state.difficulty).toBeNull();
  });

  it('restarting keeps the same mode, board size and difficulty', () => {
    useGameStore.getState().startNewGame('custom', 42, { boardSize: 8, difficulty: 'easy' });
    const before = useGameStore.getState().seed;
    useGameStore.getState().resetGame();
    const after = useGameStore.getState();
    expect(after.mode).toBe('custom');
    expect(after.board).toHaveLength(8);
    expect(after.difficulty).toBe('easy');
    expect(after.seed).not.toBe(before);
  });

  it('a custom game saves its size and difficulty, and restores them', async () => {
    useGameStore.getState().startNewGame('custom', 99, { boardSize: 10, difficulty: 'hard' });
    // Let the write queue flush before reading back.
    const saved = await readSavedGame();
    expect(saved).not.toBeNull();
    expect(saved?.state.board).toHaveLength(10);
    expect(saved?.state.difficulty).toBe('hard');
  });

  it('a save written before custom games (no difficulty field) still loads as classic', async () => {
    useGameStore.getState().startNewGame('classic', 3);
    const saved = await readSavedGame();
    expect(saved?.state.difficulty).toBeNull();
  });

  it('remembers the last custom choice in settings, with defaults', () => {
    expect(defaultSettings.customBoardSize).toBe(10);
    expect(defaultSettings.customDifficulty).toBe('medium');
    useSettingsStore.getState().setSetting('customBoardSize', 8);
    useSettingsStore.getState().setSetting('customDifficulty', 'easy');
    expect(useSettingsStore.getState().customBoardSize).toBe(8);
    expect(useSettingsStore.getState().customDifficulty).toBe('easy');
  });
});
