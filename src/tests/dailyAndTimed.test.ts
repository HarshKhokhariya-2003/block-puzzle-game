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

import { dailySeed, localDateKey } from '../game/daily';
import { TIMED_DURATION_MS } from '../game/engine';
import { formatCountdown } from '../components/game/TimerDisplay';
import { captureGame, readSavedGame, writeSavedGame } from '../services/persistence/savedGame';
import { useDailyStore } from '../store/dailyStore';
import { useGameStore } from '../store/gameStore';

describe('daily seed', () => {
  it('uses a local YYYY-MM-DD key', () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(localDateKey(new Date(2026, 11, 22))).toBe('2026-12-22');
  });

  it('gives the same seed for the same date and different seeds for different dates', () => {
    expect(dailySeed('2026-12-22')).toBe(dailySeed('2026-12-22'));
    expect(dailySeed('2026-12-22')).not.toBe(dailySeed('2026-12-23'));
    expect(dailySeed('2026-12-22')).toBeGreaterThanOrEqual(0);
  });

  it('deals the same first tray for everyone on the same date', () => {
    const seed = dailySeed(localDateKey());
    useGameStore.getState().startNewGame('daily', seed);
    const first = JSON.stringify(useGameStore.getState().tray);
    useGameStore.getState().startNewGame('daily', seed);
    expect(JSON.stringify(useGameStore.getState().tray)).toBe(first);
  });
});

describe('timed mode', () => {
  beforeEach(() => {
    useGameStore.getState().startNewGame('classic', 1);
  });

  it('starts with the full run length and no daily flag', () => {
    useGameStore.getState().startNewGame('timed', 3);
    const state = useGameStore.getState();
    expect(state.mode).toBe('timed');
    expect(state.timeLeftMs).toBe(TIMED_DURATION_MS);
  });

  it('counts down and ends the run when time runs out', () => {
    useGameStore.getState().startNewGame('timed', 3);
    useGameStore.getState().tickTimed(1000);
    expect(useGameStore.getState().timeLeftMs).toBe(TIMED_DURATION_MS - 1000);

    useGameStore.getState().tickTimed(TIMED_DURATION_MS);
    const state = useGameStore.getState();
    expect(state.timeLeftMs).toBe(0);
    expect(state.phase).toBe('gameOver');
    expect(state.recorded).toBe(true);
  });

  it('does not count while paused', () => {
    useGameStore.getState().startNewGame('timed', 3);
    useGameStore.getState().pauseGame();
    useGameStore.getState().tickTimed(5000);
    expect(useGameStore.getState().timeLeftMs).toBe(TIMED_DURATION_MS);
  });

  it('deducts a long foreground interval in full and rejects moves after expiration', () => {
    const game = useGameStore.getState();
    game.startNewGame('timed', 3);
    game.tickTimed(3700);
    expect(useGameStore.getState().timeLeftMs).toBe(TIMED_DURATION_MS - 3700);
    game.tickTimed(TIMED_DURATION_MS);
    expect(game.placeBlock(0, 0, 0)).toMatchObject({ ok: false, reason: 'game-over' });
  });

  it('keeps the remaining time when the run is saved and restored', async () => {
    useGameStore.getState().startNewGame('timed', 3);
    useGameStore.getState().tickTimed(30_000);
    useGameStore.getState().pauseGame();
    const saved = await readSavedGame();
    expect(saved?.timeLeftMs).toBe(TIMED_DURATION_MS - 30_000);
  });

  it('rejects timed saves without a playable countdown', async () => {
    useGameStore.getState().startNewGame('timed', 3);
    const state = useGameStore.getState();
    writeSavedGame(captureGame(state, state.startedAt, null, 0));
    expect(await readSavedGame()).toBeNull();
    writeSavedGame(captureGame(state, state.startedAt, null));
    expect(await readSavedGame()).toBeNull();
  });

  it('leaves non-timed saves without a clock', () => {
    const saved = captureGame(useGameStore.getState(), Date.now(), null);
    expect(saved.timeLeftMs).toBeNull();
  });
});

describe('daily attempt', () => {
  beforeEach(() => {
    useGameStore.getState().startNewGame('classic', 1);
    useDailyStore.setState({ results: {}, activeDate: null });
  });

  it('marks today as used as soon as the daily starts', () => {
    useGameStore.getState().startNewGame('daily', dailySeed(localDateKey()));
    const { results, activeDate } = useDailyStore.getState();
    expect(activeDate).toBe(localDateKey());
    expect(results[localDateKey()]).toBeNull();
  });

  it('records the finished score for the day', () => {
    useGameStore.getState().startNewGame('daily', dailySeed(localDateKey()));
    useDailyStore.getState().recordResult({ score: 420, lines: 9 });
    const { results, activeDate } = useDailyStore.getState();
    expect(results[localDateKey()]).toEqual({ score: 420, lines: 9 });
    expect(activeDate).toBeNull();
  });

  it('cannot be restarted', () => {
    useGameStore.getState().startNewGame('daily', dailySeed(localDateKey()));
    const before = useGameStore.getState().board;
    const seedTray = JSON.stringify(useGameStore.getState().tray);
    useGameStore.getState().resetGame();
    expect(useGameStore.getState().board).toBe(before);
    expect(JSON.stringify(useGameStore.getState().tray)).toBe(seedTray);
  });

  it('blocks another daily attempt without overwriting the current save', () => {
    const game = useGameStore.getState();
    expect(game.startNewGame('daily', dailySeed(localDateKey()))).toBe(true);
    game.startNewGame('classic', 7);
    const save = useGameStore.getState().savedGame;
    expect(game.startNewGame('daily')).toBe(false);
    expect(useGameStore.getState().savedGame).toBe(save);
  });

  it('resumes today’s daily save and rejects an attempt from an earlier date', () => {
    const game = useGameStore.getState();
    game.startNewGame('daily', dailySeed(localDateKey()));
    expect(game.continueSavedGame()).toBe(true);
    const earlier = new Date();
    earlier.setDate(earlier.getDate() - 1);
    const date = localDateKey(earlier);
    useDailyStore.setState({ activeDate: date, results: { [date]: null } });
    expect(game.continueSavedGame()).toBe(false);
  });
});

describe('formatCountdown', () => {
  it('formats minutes and seconds, rounding up while time remains', () => {
    expect(formatCountdown(120_000)).toBe('2:00');
    expect(formatCountdown(61_000)).toBe('1:01');
    expect(formatCountdown(999)).toBe('0:01');
    expect(formatCountdown(0)).toBe('0:00');
  });
});
