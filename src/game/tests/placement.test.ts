import { SHAPES, getShapeById, requireShape } from '../shapes/registry';
import { canPlace, checkPlacement, createEmptyBoard, getLegalPositions, hasLegalPosition, placeShape, boardFromRows } from '../engine';
import { emptyRows, withRow } from './helpers';

describe('shape registry', () => {
  it('has at least 40 shapes with unique ids and unique geometry', () => {
    expect(SHAPES.length).toBeGreaterThanOrEqual(40);
    expect(new Set(SHAPES.map(s => s.id)).size).toBe(SHAPES.length);
    const geo = new Set(SHAPES.map(s => s.cells.map(c => c.join(',')).join(';')));
    expect(geo.size).toBe(SHAPES.length);
  });

  it('every shape has consistent metadata', () => {
    for (const s of SHAPES) {
      expect(s.blockCount).toBe(s.cells.length);
      expect(Math.max(...s.cells.map(c => c[0])) + 1).toBe(s.height);
      expect(Math.max(...s.cells.map(c => c[1])) + 1).toBe(s.width);
      expect(Math.min(...s.cells.map(c => c[0]))).toBe(0);
      expect(Math.min(...s.cells.map(c => c[1]))).toBe(0);
      expect(['small', 'medium', 'large']).toContain(s.size);
      expect(s.weight).toBeGreaterThan(0);
      expect(s.width).toBeLessThanOrEqual(5);
      expect(s.height).toBeLessThanOrEqual(5);
    }
  });

  it('contains every required family', () => {
    const ids = SHAPES.map(s => s.id);
    for (const prefix of ['dot', 'line2', 'line3', 'line4', 'line5', 'sq2', 'sq3', 'corner3', 'L5', 'L4', 'T4', 'S4', 'plus', 'stair']) {
      expect(ids.some(i => i.startsWith(`${prefix}_`))).toBe(true);
    }
    // lines in both directions
    expect(requireShape('line5_0')).toMatchObject({ width: 5, height: 1 });
    expect(requireShape('line5_90')).toMatchObject({ width: 1, height: 5 });
    // chiral shapes exist in both orientations
    expect(getShapeById('L4_0')).toBeDefined();
    expect(getShapeById('L4_0m')).toBeDefined();
    expect(() => requireShape('nope')).toThrow();
  });
});

describe('placement', () => {
  const empty = createEmptyBoard();

  it('accepts a valid placement and checks every cell', () => {
    expect(checkPlacement(empty, requireShape('sq2_0'), 3, 3)).toBe('ok');
    expect(canPlace(empty, requireShape('plus_0'), 0, 0)).toBe(true);
  });

  it('rejects out-of-bounds placements on every edge', () => {
    const sq = requireShape('sq2_0');
    expect(checkPlacement(empty, sq, -1, 0)).toBe('out-of-bounds');
    expect(checkPlacement(empty, sq, 0, -1)).toBe('out-of-bounds');
    expect(checkPlacement(empty, sq, 7, 0)).toBe('out-of-bounds');
    expect(checkPlacement(empty, sq, 0, 7)).toBe('out-of-bounds');
    expect(checkPlacement(empty, sq, 6, 6)).toBe('ok');
    expect(checkPlacement(empty, requireShape('line5_0'), 0, 4)).toBe('out-of-bounds');
    expect(checkPlacement(empty, requireShape('line5_0'), 0, 3)).toBe('ok');
    expect(checkPlacement(empty, sq, 0.5, 0)).toBe('out-of-bounds');
  });

  it('detects collisions with occupied cells', () => {
    const b = boardFromRows(withRow(emptyRows(), 3, '...1....'));
    expect(checkPlacement(b, requireShape('line3_0'), 3, 2)).toBe('collision');
    expect(checkPlacement(b, requireShape('line3_0'), 3, 4)).toBe('ok');
    expect(checkPlacement(b, requireShape('sq2_0'), 2, 3)).toBe('collision');
  });

  it('respects irregular geometry: a shape may fit around an occupied bounding-box corner', () => {
    // corner3_0 = XX / X.  -> bottom-right cell of its 2x2 box is NOT used
    const blocked = boardFromRows(withRow(emptyRows(), 1, '1.......'));
    expect(checkPlacement(blocked, requireShape('corner3_0'), 0, 0)).toBe('collision'); // (1,0) is used by the shape
    const b2 = boardFromRows(withRow(emptyRows(), 1, '.1......'));
    expect(checkPlacement(b2, requireShape('corner3_0'), 0, 0)).toBe('ok'); // uses (0,0),(0,1),(1,0); (1,1) occupied but unused
    expect(checkPlacement(b2, requireShape('sq2_0'), 0, 0)).toBe('collision');
  });

  it('placeShape returns a new board with the right cells and color, leaving the input untouched', () => {
    const r = placeShape(empty, requireShape('T4_0'), 2, 2, 4);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.cells).toHaveLength(4);
    expect(r.board[2]![2]).toBe(4);
    expect(r.board[2]![4]).toBe(4);
    expect(r.board[3]![3]).toBe(4);
    expect(r.board[3]![2]).toBeNull();
    expect(empty[2]![2]).toBeNull();
  });

  it('placeShape rejects invalid placements without touching the board', () => {
    const b = boardFromRows(withRow(emptyRows(), 0, '1.......'));
    const snapshot = JSON.stringify(b);
    const r1 = placeShape(b, requireShape('dot_0'), 0, 0, 2);
    const r2 = placeShape(b, requireShape('line2_0'), 0, 7, 2);
    expect(r1).toEqual({ ok: false, reason: 'collision' });
    expect(r2).toEqual({ ok: false, reason: 'out-of-bounds' });
    expect(JSON.stringify(b)).toBe(snapshot);
  });

  it('finds all legal positions', () => {
    expect(getLegalPositions(empty, requireShape('dot_0'))).toHaveLength(64);
    expect(getLegalPositions(empty, requireShape('sq2_0'))).toHaveLength(49);
    expect(getLegalPositions(empty, requireShape('sq3_0'))).toHaveLength(36);
    expect(getLegalPositions(empty, requireShape('line5_0'))).toHaveLength(32);
    const b = boardFromRows(withRow(emptyRows(), 0, '1.......'));
    expect(getLegalPositions(b, requireShape('dot_0'))).toHaveLength(63);
  });

  it('hasLegalPosition agrees with getLegalPositions and handles full/no-fit boards', () => {
    const full = boardFromRows(Array(8).fill('11111111'));
    expect(hasLegalPosition(full, requireShape('dot_0'))).toBe(false);
    const oneHole = boardFromRows(withRow(Array(8).fill('11111111'), 4, '1111.111'));
    expect(hasLegalPosition(oneHole, requireShape('dot_0'))).toBe(true);
    expect(hasLegalPosition(oneHole, requireShape('line2_0'))).toBe(false);
    for (const s of SHAPES) {
      expect(hasLegalPosition(oneHole, s)).toBe(getLegalPositions(oneHole, s).length > 0);
    }
  });

  it('every shape can be placed somewhere on an empty board', () => {
    for (const s of SHAPES) expect(hasLegalPosition(empty, s)).toBe(true);
  });
});
