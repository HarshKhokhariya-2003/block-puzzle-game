import {
  BOARD_SIZE,
  canAnyPieceFit,
  createNewGame,
  executeMove,
  getLegalPositions,
  hasLegalPosition,
  isGameOver,
  pauseGame,
  resumeGame,
} from '../engine';
import type { GameState } from '../types/game.types';
import { ISOLATED_HOLES, emptyRows, makeState, piece, withRow } from './helpers';

const FULL = Array(8).fill('11111111');

function ok(state: GameState, slot: number, row: number, col: number, expected?: number) {
  const r = executeMove(state, slot, row, col, expected);
  if (!r.ok) throw new Error(`expected success, got ${r.reason}`);
  return r;
}

describe('executeMove: valid moves', () => {
  it('places a piece, scores its cells and reports metadata', () => {
    const state = makeState(emptyRows(), [piece('line3_0', 2), piece('dot_0'), piece('sq2_0')]);
    const r = ok(state, 0, 4, 1);
    expect(r.placedCells).toEqual([{ row: 4, col: 1 }, { row: 4, col: 2 }, { row: 4, col: 3 }]);
    expect(r.state.board[4]!.slice(0, 5)).toEqual([null, 2, 2, 2, null]);
    expect(r.state.score).toBe(3);
    expect(r.points).toEqual({ cellPoints: 3, lineBonus: 0, multiplier: 1, total: 3 });
    expect(r.linesCleared).toBe(0);
    expect(r.clearedCells).toEqual([]);
    expect(r.combo).toMatchObject({ before: 0, after: 0, increased: false });
    expect(r.newTray).toBeNull();
    expect(r.gameOver).toBe(false);
    expect(r.state.tray[0]).toBeNull();
    expect(r.state.tray[1]).toBe(state.tray[1]); // unused pieces are untouched (same objects)
    expect(r.state.tray[2]).toBe(state.tray[2]);
    expect(r.state).toMatchObject({ blocksPlaced: 3, piecesPlaced: 1, moveCount: 1, phase: 'ready' });
    expect(state.score).toBe(0); // input state never mutated
    expect(state.board[4]![1]).toBeNull();
  });

  it('single line clear: bonus 10, combo 1, cells removed, score counted once', () => {
    const state = makeState(withRow(emptyRows(), 0, '1111111.'), [piece('dot_0'), piece('dot_0'), piece('dot_0')]);
    const r = ok(state, 0, 0, 7);
    expect(r.clearedRows).toEqual([0]);
    expect(r.clearedCols).toEqual([]);
    expect(r.clearedCells).toHaveLength(8);
    expect(r.linesCleared).toBe(1);
    expect(r.points.total).toBe(1 + 10);
    expect(r.state.score).toBe(11);
    expect(r.combo).toMatchObject({ before: 0, after: 1, multiplier: 1, increased: true });
    expect(r.state.board[0]!.every(c => c === null)).toBe(true);
    expect(r.state.linesCleared).toBe(1);
  });

  it('double line clear scores 30', () => {
    const rows = withRow(withRow(emptyRows(), 0, '1111111.'), 1, '1111111.');
    const state = makeState(rows, [piece('line2_90'), piece('dot_0'), piece('dot_0')]);
    const r = ok(state, 0, 0, 7);
    expect(r.clearedRows).toEqual([0, 1]);
    expect(r.combo.after).toBe(2); // two lines at once from a fresh chain is combo 2, so x2
    expect(r.points.total).toBe(2 + 30 * 2);
  });

  it('triple line clear scores 60 and four lines scale up', () => {
    const rows = [0, 1, 2, 3].reduce((acc, i) => withRow(acc, i, '1111111.'), emptyRows());
    const three = ok(makeState(rows, [piece('line3_90'), null, null]), 0, 0, 7);
    expect(three.points.lineBonus).toBe(60);
    const four = ok(makeState(rows, [piece('line4_90'), null, null]), 0, 0, 7);
    expect(four.points.lineBonus).toBe(100);
    expect(four.points.total).toBe(4 + 100 * 4); // four lines from a fresh chain is combo 4, so x4
  });

  it('intersecting row and column: two lines, 15 unique cells', () => {
    const rows = ['1111111.', ...Array(7).fill('.......1')];
    const state = makeState(rows, [piece('dot_0'), piece('dot_0'), piece('dot_0')]);
    const r = ok(state, 0, 0, 7);
    expect(r.clearedRows).toEqual([0]);
    expect(r.clearedCols).toEqual([7]);
    expect(r.linesCleared).toBe(2);
    expect(r.clearedCells).toHaveLength(15);
    expect(r.points.total).toBe(1 + 30 * 2);
    expect(r.state.board.flat().every(c => c === null)).toBe(true);
  });

  it('does not apply gravity after a clear', () => {
    const rows = withRow(withRow(withRow(emptyRows(), 0, '..3.....'), 1, '1111111.'), 2, '5.......');
    const r = ok(makeState(rows, [piece('dot_0'), null, null]), 0, 1, 7);
    expect(r.state.board[0]![2]).toBe(3);
    expect(r.state.board[2]![0]).toBe(5);
    expect(r.state.board[1]!.every(c => c === null)).toBe(true);
  });
});

describe('executeMove: combo', () => {
  const row0 = withRow(emptyRows(), 0, '1111111.');
  const row1 = withRow(emptyRows(), 1, '1111111.');

  it('increases on consecutive clears, multiplies the line bonus, and tracks the max', () => {
    let state = makeState(row0, [piece('dot_0'), piece('dot_0'), piece('dot_0')]);
    let r = ok(state, 0, 0, 7);
    expect([r.combo.after, r.combo.multiplier, r.points.total]).toEqual([1, 1, 11]);

    state = { ...r.state, board: makeState(row1, []).board };
    r = ok(state, 1, 1, 7);
    expect([r.combo.after, r.combo.multiplier, r.points.total]).toEqual([2, 2, 1 + 20]);

    state = { ...r.state, board: makeState(row0, []).board };
    r = ok(state, 2, 0, 7);
    expect(r.combo.after).toBe(3);
    expect(r.state.maxCombo).toBe(3);
  });

  it('the combo grows by the lines cleared: 1 line, 1 line, then 2 lines at once gives 1, 2, 4', () => {
    let state = makeState(row0, [piece('dot_0'), null, null]);
    let r = ok(state, 0, 0, 7);
    expect(r.combo.after).toBe(1);

    state = { ...r.state, board: makeState(row1, []).board, tray: [piece('dot_0'), null, null] };
    r = ok(state, 0, 1, 7);
    expect(r.combo.after).toBe(2);

    const twoRows = withRow(withRow(emptyRows(), 0, '111111..'), 1, '111111..');
    state = { ...r.state, board: makeState(twoRows, []).board, tray: [piece('sq2_0'), null, null] };
    r = ok(state, 0, 0, 6);
    expect(r.linesCleared).toBe(2);
    expect(r.combo).toMatchObject({ after: 4, multiplier: 4 });
    expect(r.points.lineBonus).toBe(30);
  });

  it('resets when a placement clears nothing but keeps maxCombo', () => {
    const state = makeState(emptyRows(), [piece('dot_0'), null, null], { combo: 3, maxCombo: 3 });
    const r = ok(state, 0, 4, 4);
    expect(r.combo).toMatchObject({ before: 3, after: 0, reset: true });
    expect(r.state.combo).toBe(0);
    expect(r.state.maxCombo).toBe(3);
  });
});

describe('executeMove: tray', () => {
  it('keeps unused pieces until all three are placed, then deals a new tray', () => {
    let s = makeState(emptyRows(), [piece('dot_0', 1), piece('dot_0', 2), piece('dot_0', 3)], { rngState: 77 });
    s = ok(s, 1, 0, 0).state;
    expect(s.tray.map(p => p?.color ?? null)).toEqual([1, null, 3]);
    s = ok(s, 0, 0, 1).state;
    expect(s.trayCount).toBe(1);
    const last = ok(s, 2, 0, 2);
    expect(last.newTray).toHaveLength(3);
    expect(last.state.tray).toEqual(last.newTray);
    expect(last.state.tray.every(Boolean)).toBe(true);
    expect(last.state.trayCount).toBe(2);
    expect(last.state.rngState).not.toBe(77);
    expect(last.state.recentShapeIds.length).toBeGreaterThanOrEqual(3);
  });

  it('generates the next tray before checking game over', () => {
    // Last piece placed; the board is crowded but the NEW tray decides game over.
    const base = makeState(ISOLATED_HOLES, [piece('dot_0'), null, null], { score: 99999 });
    let sawOver = false;
    let sawContinue = false;
    for (let seed = 0; seed < 200; seed++) {
      const r = ok({ ...base, rngState: seed }, 0, 0, 0);
      expect(r.newTray).not.toBeNull();
      const fits = r.state.tray.some(p => p && hasLegalPosition(r.state.board, p.shape));
      expect(r.gameOver).toBe(!fits);
      expect(r.state.phase).toBe(fits ? 'ready' : 'gameOver');
      if (r.gameOver) sawOver = true;
      else sawContinue = true;
    }
    expect(sawOver && sawContinue).toBe(true);
  });
});

describe('game over detection', () => {
  it('ends only when no remaining piece fits', () => {
    const board = makeState(withRow(FULL, 4, '1111.111'), []).board;
    expect(canAnyPieceFit(board, [piece('line3_0'), piece('dot_0'), piece('sq3_0')])).toBe(true); // only the dot fits
    expect(isGameOver(board, [piece('line3_0'), piece('dot_0'), piece('sq3_0')])).toBe(false);
    expect(isGameOver(board, [piece('line3_0'), piece('sq3_0'), null])).toBe(true);
    expect(isGameOver(board, [null, null, null])).toBe(false); // empty tray => deal first
    expect(isGameOver(board, [null, piece('dot_0'), null])).toBe(false);
  });

  it('a move that leaves nothing placeable triggers game over', () => {
    const state = makeState(ISOLATED_HOLES, [piece('dot_0'), piece('sq2_0'), piece('sq2_0')]);
    const r = ok(state, 0, 0, 0);
    expect(r.gameOver).toBe(true);
    expect(r.state.phase).toBe('gameOver');
    expect(executeMove(r.state, 1, 0, 0)).toMatchObject({ ok: false, reason: 'game-over' });
  });

  it('a move that leaves one fitting piece keeps the game going', () => {
    const state = makeState(ISOLATED_HOLES, [piece('dot_0'), piece('dot_0'), piece('sq2_0')]);
    const r = ok(state, 0, 0, 0);
    expect(r.gameOver).toBe(false);
    expect(r.state.phase).toBe('ready');
  });
});

describe('executeMove: invalid moves leave the state untouched', () => {
  const state = makeState(withRow(emptyRows(), 0, '1.......'), [piece('line2_0'), piece('dot_0'), null]);

  it.each([
    ['out of bounds (right)', 0, 0, 7, 'out-of-bounds'],
    ['out of bounds (negative)', 0, -1, 0, 'out-of-bounds'],
    ['out of bounds (bottom)', 1, 8, 0, 'out-of-bounds'],
    ['non-integer position', 1, 0.5, 2, 'out-of-bounds'],
    ['collision', 1, 0, 0, 'collision'],
    ['empty slot', 2, 3, 3, 'slot-empty'],
    ['slot too high', 3, 3, 3, 'invalid-slot'],
    ['slot negative', -1, 3, 3, 'invalid-slot'],
    ['slot not an integer', 0.5, 3, 3, 'invalid-slot'],
  ] as const)('%s', (_name, slot, row, col, reason) => {
    const snapshot = JSON.stringify(state);
    const r = executeMove(state, slot, row, col);
    expect(r).toEqual({ ok: false, state, reason });
    expect(r.state).toBe(state); // same reference
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it('rejects moves while paused, busy, or game over', () => {
    expect(executeMove({ ...state, phase: 'paused' }, 1, 3, 3)).toMatchObject({ ok: false, reason: 'paused' });
    for (const phase of ['placing', 'clearing', 'generating'] as const) {
      expect(executeMove({ ...state, phase }, 1, 3, 3)).toMatchObject({ ok: false, reason: 'busy' });
    }
    expect(executeMove({ ...state, phase: 'gameOver' }, 1, 3, 3)).toMatchObject({ ok: false, reason: 'game-over' });
  });

  it('accepts a move while dragging (the phase the UI is in when the finger lifts)', () => {
    expect(executeMove({ ...state, phase: 'dragging' }, 1, 3, 3).ok).toBe(true);
  });
});

describe('duplicate move protection', () => {
  it('the same slot cannot be placed twice and stale moves are rejected', () => {
    const s0 = makeState(emptyRows(), [piece('dot_0'), piece('dot_0'), piece('dot_0')]);
    const r1 = ok(s0, 0, 0, 0, 0);
    expect(executeMove(r1.state, 0, 1, 1)).toMatchObject({ ok: false, reason: 'slot-empty' });
    // A duplicate gesture still carrying the old move number:
    expect(executeMove(r1.state, 1, 1, 1, 0)).toMatchObject({ ok: false, reason: 'stale-move' });
    expect(executeMove(r1.state, 1, 1, 1, 1).ok).toBe(true);
    expect(r1.state.score).toBe(1); // no repeated score update
  });
});

describe('pause / resume', () => {
  it('pauses from ready and resumes back; other phases are untouched', () => {
    const s = createNewGame(1);
    const p = pauseGame(s);
    expect(p.phase).toBe('paused');
    expect(resumeGame(p).phase).toBe('ready');
    expect(resumeGame(s)).toBe(s);
    const over = { ...s, phase: 'gameOver' as const };
    expect(pauseGame(over)).toBe(over);
  });
});

describe('save / restore and determinism', () => {
  it('a state survives a JSON round trip and continues identically', () => {
    let a = createNewGame(2024);
    for (let i = 0; i < 4; i++) {
      const slot = a.tray.findIndex(Boolean);
      const pos = getLegalPositions(a.board, a.tray[slot]!.shape)[0]!;
      a = ok(a, slot, pos.row, pos.col).state;
    }
    const b: GameState = JSON.parse(JSON.stringify(a));
    expect(b).toEqual(a);
    const slot = a.tray.findIndex(Boolean);
    const pos = getLegalPositions(a.board, a.tray[slot]!.shape)[0]!;
    expect(ok(b, slot, pos.row, pos.col).state).toEqual(ok(a, slot, pos.row, pos.col).state);
  });

  it('the same seed and same moves produce the same game', () => {
    const play = () => {
      let s = createNewGame(31337);
      for (let i = 0; i < 12; i++) {
        const slot = s.tray.findIndex(Boolean);
        const pos = getLegalPositions(s.board, s.tray[slot]!.shape)[0];
        if (!pos) break;
        const r = executeMove(s, slot, pos.row, pos.col);
        if (!r.ok) break;
        s = r.state;
      }
      return s;
    };
    expect(play()).toEqual(play());
  });
});

describe('integration: complete games', () => {
  it.each([1, 2, 3, 4, 5, 6])('seed %i: a greedy bot plays to game over without breaking invariants', seed => {
    let s = createNewGame(seed);
    let lastScore = 0;
    let moves = 0;
    while (s.phase !== 'gameOver' && moves < 3000) {
      let moved = false;
      for (let slot = 0; slot < 3 && !moved; slot++) {
        const p = s.tray[slot];
        if (!p) continue;
        const pos = getLegalPositions(s.board, p.shape)[0];
        if (!pos) continue;
        const r = executeMove(s, slot, pos.row, pos.col);
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        s = r.state;
        moved = true;
        moves++;
        expect(s.score).toBeGreaterThanOrEqual(lastScore);
        lastScore = s.score;
        expect(s.tray).toHaveLength(3);
        expect(s.tray.some(Boolean)).toBe(true);
        expect(s.board).toHaveLength(BOARD_SIZE);
        expect(s.board.flat().every(c => c === null || (c >= 0 && c < 8))).toBe(true);
        expect(r.gameOver).toBe(s.phase === 'gameOver');
      }
      if (!moved) throw new Error('bot found no move but game is not over');
    }
    expect(s.phase).toBe('gameOver');
    expect(s.piecesPlaced).toBe(moves);
    expect(isGameOver(s.board, s.tray)).toBe(true);
    expect(s.maxCombo).toBeGreaterThanOrEqual(s.combo);
  });
});
