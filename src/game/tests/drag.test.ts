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

import { executeMove, createEmptyBoard, withCells } from '../engine';
import { computeGameLayout } from '../layout/boardLayout';
import { computeTrayLayout, fitShapeInSlot } from '../layout/trayLayout';
import { gridToOverlay, slotLocalToOverlay, topLeftToGrid } from '../layout/coordinateUtils';
import {
  buildPlacementTable,
  buildPlacementTables,
  computeLift,
  decodeLineMask,
  encodeLines,
  floatingCenter,
  snapAnchor,
  snapAxis,
  tableIndex,
} from '../gestures/dragMath';
import { computeDragGeometry } from '../gestures/useDragCoordinates';
import { isHeldPiece, pieceKey } from '../gestures/pieceKey';
import { createDragConfig, defaultDragConfig } from '../gestures/dragConfig';
import { DragPhase } from '../gestures/drag.types';
import { createAnimationConfig, defaultAnimationConfig } from '../animations/animationConfig';
import { SHAPES, requireShape } from '../shapes/registry';
import { emptyRows, makeState, piece, withRow } from './helpers';
import { useGameStore } from '../../store/gameStore';

const cfg = defaultDragConfig;
const DEVICES: Array<[string, number, number, number, number]> = [
  ['small Android 320x568', 320, 568, 24, 0],
  ['Android 360x640', 360, 640, 24, 48],
  ['iPhone SE 375x667', 375, 667, 20, 0],
  ['iPhone 15 393x852', 393, 852, 59, 34],
  ['Pixel 412x915', 412, 915, 36, 24],
  ['iPhone Pro Max 430x932', 430, 932, 59, 34],
  ['tablet 768x1024', 768, 1024, 24, 0],
];
const layoutFor = (w: number, h: number, t: number, b: number) =>
  computeGameLayout({ width: w, height: h, insetTop: t, insetBottom: b });

describe('finger offset', () => {
  it('keeps a minimum clearance on small boards and scales with the cell on large ones', () => {
    expect(computeLift(20, cfg)).toBe(cfg.minLiftPx);
    expect(computeLift(60, cfg)).toBeCloseTo(60 * cfg.liftCells);
  });

  it('puts the bottom of every shape the same distance above the finger', () => {
    const lift = computeLift(40, cfg);
    for (const shape of SHAPES) {
      const c = floatingCenter(200, 500, shape.height, 40, lift);
      expect(c.x).toBe(200);
      expect(c.y + (shape.height * 40) / 2).toBeCloseTo(500 - lift);
    }
  });

  it('is configurable', () => {
    const wide = createDragConfig({ liftCells: 2, minLiftPx: 10 });
    expect(computeLift(40, wide)).toBe(80);
    expect(createDragConfig()).toEqual(defaultDragConfig);
  });
});

describe('snapAxis', () => {
  it('rounds to the nearest cell', () => {
    expect(snapAxis(2.4, -100, 7, 0.14, 0.7)).toEqual({ anchor: 2, inside: true });
    expect(snapAxis(2.6, -100, 7, 0.14, 0.7)).toEqual({ anchor: 3, inside: true });
  });

  it('does not flicker: the previous cell is kept until the piece is clearly closer to the next', () => {
    expect(snapAxis(2.55, 2, 7, 0.14, 0.7).anchor).toBe(2);
    expect(snapAxis(2.66, 2, 7, 0.14, 0.7).anchor).toBe(3);
    // wobbling around the boundary never changes the cell
    let prev = 2;
    for (const f of [2.45, 2.52, 2.48, 2.58, 2.51, 2.6]) prev = snapAxis(f, prev, 7, 0.14, 0.7).anchor;
    expect(prev).toBe(2);
  });

  it('pulls pieces slightly past an edge onto the edge anchor, but not far-away pieces', () => {
    expect(snapAxis(-0.4, -100, 7, 0.14, 0.7)).toEqual({ anchor: 0, inside: true });
    expect(snapAxis(7.5, -100, 7, 0.14, 0.7).inside).toBe(true);
    expect(snapAxis(-1.2, -100, 7, 0.14, 0.7).inside).toBe(false);
    expect(snapAxis(8.4, -100, 7, 0.14, 0.7).inside).toBe(false);
  });

  it('never returns negative zero', () => {
    expect(Object.is(snapAxis(-0.3, -100, 7, 0.14, 0.7).anchor, 0)).toBe(true);
  });
});

describe('finger -> grid mapping across devices', () => {
  describe.each(DEVICES)('%s', (_n, w, h, t, b) => {
    const layout = layoutFor(w, h, t, b);
    const boardX = (w - layout.margin * 2 - layout.boardSize) / 2; // board is centered in the play area
    const boardY = 20;
    const lift = computeLift(layout.cell, cfg);

    it('a piece held exactly over any legal anchor snaps to that anchor (every shape, every anchor)', () => {
      for (const shape of SHAPES) {
        for (let row = 0; row <= 8 - shape.height; row++) {
          for (let col = 0; col <= 8 - shape.width; col++) {
            const origin = gridToOverlay(layout, boardX, boardY, row, col);
            // finger that places the piece exactly there
            const fx = origin.x + (shape.width * layout.cell) / 2;
            const fy = origin.y + shape.height * layout.cell + lift;
            const c = floatingCenter(fx, fy, shape.height, layout.cell, lift);
            const f = topLeftToGrid(layout, boardX, boardY, c.x - (shape.width * layout.cell) / 2, c.y - (shape.height * layout.cell) / 2);
            const snap = snapAnchor(f.row, f.col, -100, -100, shape.height, shape.width, cfg);
            expect(snap).toEqual({ row, col, inside: true });
          }
        }
      }
    });

    it('a piece a little off-center still snaps to the nearest cell, and far outside is "outside"', () => {
      const shape = requireShape('sq2_0');
      const origin = gridToOverlay(layout, boardX, boardY, 3, 4);
      const left = origin.x + layout.cell * 0.3;
      const top = origin.y - layout.cell * 0.3;
      const f = topLeftToGrid(layout, boardX, boardY, left, top);
      expect(snapAnchor(f.row, f.col, -100, -100, shape.height, shape.width, cfg)).toEqual({ row: 3, col: 4, inside: true });
      const far = topLeftToGrid(layout, boardX, boardY, boardX - layout.cell * 4, boardY + layout.boardSize + layout.cell * 3);
      expect(snapAnchor(far.row, far.col, -100, -100, shape.height, shape.width, cfg).inside).toBe(false);
    });

    it('geometry has measured tray centers inside their slots and a tray scale <= 1', () => {
      const tray = [piece('dot_0'), piece('line5_0'), null];
      const g = computeDragGeometry(layout, { x: 7, y: 11 }, { x: 5, y: 600 }, tray, cfg);
      expect(g.slots).toHaveLength(3);
      expect(g.boardX).toBe(7);
      expect(g.slots[2]?.present).toBe(false);
      computeTrayLayout(layout).forEach((rect, i) => {
        const s = g.slots[i];
        if (!s) throw new Error('missing slot');
        expect(s.originX).toBeCloseTo(5 + rect.x);
        expect(s.originY).toBeCloseTo(600 + rect.y);
        expect(s.trayCenterX).toBeGreaterThanOrEqual(s.originX);
        expect(s.trayCenterX).toBeLessThanOrEqual(s.originX + rect.width);
        expect(s.trayScale).toBeLessThanOrEqual(1 + 1e-9);
      });
      const fit = fitShapeInSlot(requireShape('line5_0'), computeTrayLayout(layout)[1]!, layout.trayCell);
      expect(g.slots[1]?.trayScale).toBeCloseTo(fit.cell / layout.cell);
      expect(g.lift).toBeCloseTo(lift);
    });
  });

  it('slot-local touch points convert to overlay coordinates without drift', () => {
    expect(slotLocalToOverlay(100, 640, 12.5, -30)).toEqual({ x: 112.5, y: 610 });
  });
});

describe('placement tables (engine-backed validation and line prediction)', () => {
  it('on an empty board every in-bounds anchor is valid and nothing completes a line', () => {
    const board = createEmptyBoard();
    for (const shape of SHAPES) {
      const table = buildPlacementTable(board, { shape, color: 0 });
      expect(table).toHaveLength(64);
      let valid = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const inBounds = r + shape.height <= 8 && c + shape.width <= 8;
          expect(table[tableIndex(r, c)] !== -1).toBe(inBounds);
          if (inBounds) {
            valid++;
            expect(table[tableIndex(r, c)]).toBe(0);
          }
        }
      }
      expect(valid).toBe((9 - shape.height) * (9 - shape.width));
    }
  });

  it('rejects overlapping placements', () => {
    const board = withCells(createEmptyBoard(), [{ row: 3, col: 3 }], 2);
    const table = buildPlacementTable(board, { shape: requireShape('sq2_0'), color: 1 });
    // a 2x2 anchored at (2..3, 2..3) covers the occupied cell
    for (const [r, c] of [[2, 2], [2, 3], [3, 2], [3, 3]] as const) expect(table[tableIndex(r, c)]).toBe(-1);
    expect(table[tableIndex(4, 4)]).toBe(0);
  });

  it('predicts completed rows and columns, matching what the engine really clears', () => {
    // row 5 has a 2-cell hole at cols 3-4; column 6 has one hole at row 0
    let rows = withRow(emptyRows(), 5, '111..111');
    rows = rows.map((line, r) => (r === 0 ? line : line.slice(0, 6) + '1' + line.slice(7)));
    const state = makeState(rows, [piece('line2_0'), piece('dot_0'), piece('sq2_0')]);
    for (let slot = 0; slot < 3; slot++) {
      const p = state.tray[slot]!;
      const table = buildPlacementTable(state.board, p);
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const code = table[tableIndex(r, c)] as number;
          const result = executeMove(state, slot, r, c);
          if (code === -1) {
            expect(result.ok).toBe(false);
          } else {
            expect(result.ok).toBe(true);
            if (result.ok) {
              const decoded = decodeLineMask(code);
              expect(decoded.rows).toEqual([...result.clearedRows]);
              expect(decoded.cols).toEqual([...result.clearedCols]);
            }
          }
        }
      }
    }
    // spot check: the horizontal domino at (5,3) completes row 5 only
    const t = buildPlacementTable(state.board, state.tray[0]!);
    expect(decodeLineMask(t[tableIndex(5, 3)] as number)).toEqual({ rows: [5], cols: [] });
    // and the dot at (0,6) completes column 6
    const d = buildPlacementTable(state.board, state.tray[1]!);
    expect(decodeLineMask(d[tableIndex(0, 6)] as number)).toEqual({ rows: [], cols: [6] });
  });

  it('supports several lines at once and does not mutate the board', () => {
    let rows = emptyRows();
    rows = withRow(rows, 2, '11111.11');
    rows = withRow(rows, 6, '11111.11');
    const board = makeState(rows, [null, null, null]).board;
    const snapshot = JSON.stringify(board);
    const table = buildPlacementTable(board, piece('line5_90'));
    expect(JSON.stringify(board)).toBe(snapshot);
    // the vertical I5 on column 5 starting at row 1 spans rows 1..5 and completes row 2 only;
    // starting at row 2 spans 2..6 and completes rows 2 and 6 (plus nothing else)
    expect(decodeLineMask(table[tableIndex(2, 5)] as number)).toEqual({ rows: [2, 6], cols: [] });
    expect(decodeLineMask(table[tableIndex(1, 5)] as number)).toEqual({ rows: [2], cols: [] });
  });

  it('handles a used (null) tray slot and builds all three tables', () => {
    const tables = buildPlacementTables(createEmptyBoard(), [piece('dot_0'), null, piece('sq3_0')]);
    expect(tables).toHaveLength(3);
    expect(tables[1]?.every(v => v === -1)).toBe(true);
  });

  it('keeps preview masks in sync with engine clears across the shape registry', () => {
    const source = makeState([
      '11111111', '........', '..11.11.', '.1...1..', '...1....', '..11..1.', '.......1', '1111111.',
    ], [null, null, null]);
    for (const shape of SHAPES) {
      const candidate = { shape, color: 4 };
      const state = { ...source, tray: [candidate, null, null] };
      const preview = buildPlacementTable(state.board, candidate);
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const move = executeMove(state, 0, row, col);
          const predicted = preview[tableIndex(row, col)];
          expect(predicted).toBe(move.ok ? encodeLines(move.clearedRows, move.clearedCols) : -1);
        }
      }
    }
  });

  it('encodes and decodes line masks symmetrically', () => {
    const m = encodeLines([0, 7], [3, 4]);
    expect(decodeLineMask(m)).toEqual({ rows: [0, 7], cols: [3, 4] });
    expect(encodeLines([], [])).toBe(0);
  });
});

describe('gesture-related game transactions (store)', () => {
  beforeEach(() => useGameStore.getState().startNewGame('classic', 7));

  it('an invalid release never changes the board, score or tray', () => {
    const before = useGameStore.getState();
    const r1 = before.placeBlock(0, 7, 7); // out of bounds for anything wider than 1 cell
    const r2 = before.placeBlock(1, -1, 0);
    const after = useGameStore.getState();
    if (!r1.ok) expect(after.board).toBe(before.board);
    expect(r2.ok).toBe(false);
    expect(after.moveCount).toBe(before.moveCount + (r1.ok ? 1 : 0));
  });

  it('rapid repeated placement of the same slot only succeeds once (no double placement or double score)', () => {
    const s = useGameStore.getState();
    const first = s.placeBlock(0, 0, 0);
    const scoreAfterFirst = useGameStore.getState().score;
    const second = useGameStore.getState().placeBlock(0, 4, 4);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.reason).toBe('slot-empty');
    expect(useGameStore.getState().score).toBe(scoreAfterFirst);
    expect(useGameStore.getState().moveCount).toBe(1);
  });

  it('cannot place while paused or after game over', () => {
    useGameStore.getState().pauseGame();
    const paused = useGameStore.getState().placeBlock(0, 0, 0);
    expect(paused.ok).toBe(false);
    if (!paused.ok) expect(paused.reason).toBe('paused');
    useGameStore.getState().resumeGame();

    const over = makeState(emptyRows(), [piece('dot_0'), null, null], { phase: 'gameOver' });
    const res = executeMove(over, 0, 0, 0);
    expect(res.ok).toBe(false);
  });

  it('a placement that completes a line clears it, scores once and refills the tray after the third piece', () => {
    let state = makeState(withRow(emptyRows(), 0, '.1111111'), [piece('dot_0'), piece('dot_0', 1), piece('dot_0', 2)]);
    const a = executeMove(state, 0, 0, 0);
    expect(a.ok).toBe(true);
    if (!a.ok) return;
    expect(a.linesCleared).toBe(1);
    expect(a.newTray).toBeNull();
    state = a.state;
    const b = executeMove(state, 1, 5, 5);
    if (!b.ok) throw new Error('Expected legal second move');
    const held = pieceKey(b.state.tray[2]);
    const c = executeMove(b.state, 2, 6, 6);
    expect(c.ok && c.newTray && c.newTray.length).toBe(3);
    if (!c.ok) throw new Error('Expected legal final move');
    const heldKeys = [-1, -1, held];
    expect(pieceKey(c.piece)).toBe(held);
    expect(c.state.board[6]?.[6]).toBe(c.piece.color);
    expect(isHeldPiece(2, pieceKey(c.state.tray[2]), 2, heldKeys)).toBe(false);
  });
});

describe('configuration', () => {
  it('drag phases are distinct numbers', () => {
    const values = Object.values(DragPhase);
    expect(new Set(values).size).toBe(values.length);
    expect(DragPhase.Idle).toBe(0);
  });

  it('animation timings default to the spec and can be overridden', () => {
    expect(defaultAnimationConfig).toMatchObject({
      pickupMs: 120,
      growMs: 150,
      placeMs: 100,
      returnMs: 220,
      previewFadeMs: 80,
      landBounceMs: 160,
    });
    expect(createAnimationConfig({ returnMs: 300 }).returnMs).toBe(300);
    expect(createAnimationConfig({ returnMs: 300 }).pickupMs).toBe(120);
  });
});
