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

import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { STORAGE_KEYS } from '../constants';
import { playDropFeedback } from '../hooks/useGameFeedback';
import { playEffect } from '../services/audio';
import { playHaptic } from '../services/haptics';
import { readSavedGame } from '../services/persistence/savedGame';
import { useGameStore } from '../store/gameStore';
import { useStatsStore, defaultStats } from '../store/statsStore';
import { useSettingsStore, defaultSettings } from '../store/settingsStore';
import { formatDuration } from '../utils/format';
import { boardFromRows } from '../game/engine';
import { requireShape } from '../game/shapes/registry';
import { ISOLATED_HOLES } from '../game/tests/helpers';

describe('game feedback', () => {
  const originalAppState = AppState.currentState;

  beforeEach(async () => {
    jest.clearAllMocks();
    AppState.currentState = 'active';
    useSettingsStore.getState().resetSettings();
    await useSettingsStore.persist.rehydrate();
    useStatsStore.setState(defaultStats);
  });

  afterEach(() => {
    AppState.currentState = originalAppState;
  });

  it('applies sound and haptic preferences independently and restores them from storage', async () => {
    useSettingsStore.getState().setSetting('sound', false);
    await useSettingsStore.persist.rehydrate();
    playDropFeedback('invalid');
    expect(playEffect).not.toHaveBeenCalled();
    expect(playHaptic).toHaveBeenCalledWith('invalid');

    jest.clearAllMocks();
    const { setSetting } = useSettingsStore.getState();
    setSetting('sound', true);
    setSetting('haptics', false);
    await useSettingsStore.persist.rehydrate();
    playDropFeedback('invalid');
    expect(playEffect).toHaveBeenCalledWith('invalid');
    expect(playHaptic).not.toHaveBeenCalled();
  });

  it('ignores drops while the app is backgrounded', () => {
    AppState.currentState = 'background';
    playDropFeedback('invalid');
    expect(playEffect).not.toHaveBeenCalled();
    expect(playHaptic).not.toHaveBeenCalled();
  });

  it('plays one matching cue for a placement, a clear and a consecutive clear', () => {
    const dot = { shape: requireShape('dot_0'), color: 1 };
    const game = useGameStore.getState();
    game.startNewGame('classic', 42);
    useGameStore.setState({
      board: boardFromRows(['0000000.', '0000000.', ...Array<string>(6).fill('........')]),
      tray: [dot, dot, dot],
    });
    for (const [slot, row, col] of [[0, 2, 0], [1, 0, 7], [2, 1, 7]] as const) {
      const result = game.placeBlock(slot, row, col);
      if (!result.ok) throw new Error('Expected legal move');
      playDropFeedback(result);
    }
    expect(jest.mocked(playEffect).mock.calls).toEqual([['place'], ['clear'], ['combo']]);
    expect(jest.mocked(playHaptic).mock.calls).toEqual([['place'], ['clear'], ['combo']]);
  });
});

describe('game store', () => {
  beforeEach(() => useStatsStore.setState(defaultStats));

  it('startNewGame deals an empty 8x8 board and three pieces', () => {
    useGameStore.getState().startNewGame('classic', 1);
    const s = useGameStore.getState();
    expect(s.board).toHaveLength(8);
    expect(s.board.every(r => r.length === 8 && r.every(c => c === null))).toBe(true);
    expect(s.tray.filter(Boolean)).toHaveLength(3);
    expect(s.phase).toBe('ready');
    expect(s.score).toBe(0);
  });

  it('placeBlock applies a legal move and rejects an illegal one without changing state', () => {
    useGameStore.getState().startNewGame('classic', 1);
    const before = useGameStore.getState();
    const bad = before.placeBlock(0, 99, 99);
    expect(bad.ok).toBe(false);
    expect(useGameStore.getState().moveCount).toBe(0);
    const good = before.placeBlock(0, 0, 0);
    expect(good.ok).toBe(true);
    expect(useGameStore.getState().moveCount).toBe(1);
    expect(useGameStore.getState().score).toBeGreaterThan(0);
    expect(useGameStore.getState().lastMove).toBe(good);
  });

  it('publishes a cleared board and its animation data together and keeps the clear through the next move', () => {
    const dot = { shape: requireShape('dot_0'), color: 1 };
    useGameStore.getState().startNewGame('classic', 12);
    useGameStore.setState({
      board: boardFromRows(['0000000.', ...Array<string>(7).fill('........')]),
      tray: [dot, dot, dot],
    });
    const updates: ReturnType<typeof useGameStore.getState>[] = [];
    const unsubscribe = useGameStore.subscribe(state => updates.push(state));
    try {
      const clear = useGameStore.getState().placeBlock(0, 0, 7);
      expect(clear).toMatchObject({ ok: true, linesCleared: 1 });
      expect(updates).toHaveLength(1);
      expect(updates[0]?.board[0]?.every(cell => cell === null)).toBe(true);
      expect(updates[0]?.lastClear).toBe(clear);
      const next = useGameStore.getState().placeBlock(1, 0, 0);
      expect(updates).toHaveLength(2);
      expect(updates[1]?.lastMove).toBe(next);
      expect(updates[1]?.lastClear).toBe(clear);
      useGameStore.getState().resetGame();
      expect(useGameStore.getState().lastClear).toBeNull();
    } finally {
      unsubscribe();
    }
  });

  it('celebrates crossing an established best only once per run', () => {
    useStatsStore.setState({ ...defaultStats, bestScore: 1 });
    useGameStore.getState().startNewGame('classic', 18);
    const dot = { shape: requireShape('dot_0'), color: 1 };
    useGameStore.setState({ tray: [dot, dot, dot] });

    useGameStore.getState().placeBlock(0, 0, 0);
    expect(useGameStore.getState().recordMove).toBeNull();
    useGameStore.getState().placeBlock(1, 0, 1);
    expect(useGameStore.getState().recordMove).toBe(2);
    useGameStore.getState().placeBlock(2, 0, 2);
    expect(useGameStore.getState().recordMove).toBe(2);
    expect(useGameStore.getState().bestScore).toBe(3);

    useGameStore.getState().resetGame();
    expect(useGameStore.getState().recordMove).toBeNull();
  });

  it('restores a saved board, tray and random state after a cold start', async () => {
    const game = useGameStore.getState();
    game.startNewGame('classic', 42);
    const moved = game.placeBlock(0, 0, 0);
    expect(moved.ok).toBe(true);
    game.pauseGame();
    const before = useGameStore.getState();
    expect(before.savedGame?.state.phase).toBe('ready');

    useGameStore.setState({ savedGame: null, savedGameReady: false, score: 0 });
    await game.loadSavedGame();
    expect(game.continueSavedGame()).toBe(true);
    const restored = useGameStore.getState();
    expect(restored).toMatchObject({
      board: before.board, tray: before.tray, score: before.score, moveCount: before.moveCount,
      rngState: before.rngState, recentShapeIds: before.recentShapeIds, phase: 'ready',
      lastMove: null, lastClear: null,
    });
    expect(restored.tray[1]?.shape).toBe(before.tray[1]?.shape);
  });

  it('ignores damaged saves and removes a finished game from storage', async () => {
    const game = useGameStore.getState();
    game.startNewGame('classic', 50);
    useGameStore.setState({
      board: boardFromRows(ISOLATED_HOLES),
      tray: [{ shape: requireShape('dot_0'), color: 1 }, { shape: requireShape('sq2_0'), color: 2 }, null],
    });
    expect(game.placeBlock(0, 0, 0)).toMatchObject({ ok: true, gameOver: true });
    expect(useGameStore.getState().newBest).toBe(true);
    expect(await readSavedGame()).toBeNull();
    expect(game.continueSavedGame()).toBe(false);
    await AsyncStorage.setItem(STORAGE_KEYS.game, '{invalid');
    expect(await readSavedGame()).toBeNull();
    await AsyncStorage.removeItem(STORAGE_KEYS.game);
  });

  it('restores a pending Classic reward, replaces the tray once, and records the run once', async () => {
    const game = useGameStore.getState();
    game.startNewGame('classic', 50);
    const initialGames = useStatsStore.getState().gamesPlayed;
    useGameStore.setState({
      board: boardFromRows(ISOLATED_HOLES),
      tray: [{ shape: requireShape('dot_0'), color: 1 }, { shape: requireShape('sq2_0'), color: 2 }, null],
    });
    expect(game.placeBlock(0, 0, 0, true)).toMatchObject({ ok: true, gameOver: true });
    expect(useStatsStore.getState().gamesPlayed).toBe(initialGames);
    const pending = await readSavedGame();
    expect(pending?.state.phase).toBe('gameOver');
    useGameStore.setState({ savedGame: pending });
    expect(game.continueSavedGame()).toBe(true);
    expect(game.continueWithReward(pending!)).toBe(true);
    expect(game.continueWithReward(pending!)).toBe(false);
    const resumed = await readSavedGame();
    expect(resumed?.state).toMatchObject({
      phase: 'ready', secondChanceUsed: true, score: pending?.state.score, board: pending?.state.board,
    });
    useGameStore.setState({
      board: boardFromRows(ISOLATED_HOLES),
      tray: [{ shape: requireShape('dot_0'), color: 1 }, { shape: requireShape('sq2_0'), color: 2 }, null],
    });
    expect(game.placeBlock(0, 0, 0, true)).toMatchObject({ ok: true, gameOver: true });
    game.finalizeGameOver();
    expect(useStatsStore.getState().gamesPlayed).toBe(initialGames + 1);
    expect(await readSavedGame()).toBeNull();
  });

  it('pause blocks moves and resume restores them', () => {
    useGameStore.getState().startNewGame('classic', 2);
    useGameStore.getState().pauseGame();
    expect(useGameStore.getState().phase).toBe('paused');
    const r = useGameStore.getState().placeBlock(0, 0, 0);
    expect(r.ok).toBe(false);
    useGameStore.getState().resumeGame();
    expect(useGameStore.getState().phase).toBe('ready');
  });

  it('records statistics exactly once when the game ends', () => {
    useGameStore.getState().startNewGame('classic', 3);
    const dot = { shape: requireShape('dot_0'), color: 1 };
    const sq = { shape: requireShape('sq2_0'), color: 2 };
    // Only isolated 1x1 holes remain and no placement completes a line.
    useGameStore.setState({
      board: boardFromRows(ISOLATED_HOLES),
      tray: [dot, sq, sq],
    });
    const r = useGameStore.getState().placeBlock(0, 0, 0);
    expect(r.ok && r.gameOver).toBe(true);
    expect(useGameStore.getState().phase).toBe('gameOver');
    expect(useStatsStore.getState().gamesPlayed).toBe(1);
    expect(useStatsStore.getState().bestScore).toBe(1);
    const again = useGameStore.getState().placeBlock(1, 0, 0);
    expect(again).toMatchObject({ ok: false, reason: 'game-over' });
    expect(useStatsStore.getState().gamesPlayed).toBe(1);
  });
});

describe('stats store', () => {
  beforeEach(() => useStatsStore.setState(defaultStats));
  it('records games and flags a new best score only when beaten', () => {
    const r = { score: 100, blocksPlaced: 10, linesCleared: 3, maxCombo: 2, durationMs: 5000 };
    expect(useStatsStore.getState().recordGame(r)).toBe(true);
    expect(useStatsStore.getState().recordGame({ ...r, score: 50, maxCombo: 4 })).toBe(false);
    const s = useStatsStore.getState();
    expect(s.bestScore).toBe(100);
    expect(s.gamesPlayed).toBe(2);
    expect(s.blocksPlaced).toBe(20);
    expect(s.highestCombo).toBe(4);
    expect(s.playTimeMs).toBe(10000);
  });
});

describe('settings store', () => {
  beforeEach(() => useSettingsStore.setState(defaultSettings));
  it('updates and resets settings', () => {
    useSettingsStore.getState().setSetting('haptics', false);
    expect(useSettingsStore.getState().haptics).toBe(false);
    useSettingsStore.getState().resetSettings();
    expect(useSettingsStore.getState().haptics).toBe(true);
  });

  it('remembers that the first-game tutorial was shown across a settings reset and reload', async () => {
    const settings = useSettingsStore.getState();
    expect(settings.tutorialFinished).toBe(false);
    settings.setSetting('tutorialFinished', true);
    settings.resetSettings();
    expect(useSettingsStore.getState().tutorialFinished).toBe(true);
    const stored = await AsyncStorage.getItem(STORAGE_KEYS.settings);
    expect(JSON.parse(stored ?? '{}').state.tutorialFinished).toBe(true);
  });
});

describe('formatDuration', () => {
  it('formats seconds, minutes and hours', () => {
    expect(formatDuration(5000)).toBe('5s');
    expect(formatDuration(125000)).toBe('2m 5s');
    expect(formatDuration(3_700_000)).toBe('1h 1m');
  });
});
