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

import { useGameStore } from '../store/gameStore';
import { useStatsStore, defaultStats } from '../store/statsStore';
import { useSettingsStore, defaultSettings } from '../store/settingsStore';
import { formatDuration } from '../utils/format';
import { boardFromRows } from '../game/engine';
import { requireShape } from '../game/shapes/registry';
import { ISOLATED_HOLES } from '../game/tests/helpers';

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
});

describe('formatDuration', () => {
  it('formats seconds, minutes and hours', () => {
    expect(formatDuration(5000)).toBe('5s');
    expect(formatDuration(125000)).toBe('2m 5s');
    expect(formatDuration(3_700_000)).toBe('1h 1m');
  });
});
