import { boardFromRows, countOccupied, createEmptyBoard, getCell, isCellEmpty, isInBounds, occupancyRatio, withCells } from '../engine';

describe('board', () => {
  it('creates an empty 8x8 board with 64 empty cells', () => {
    const b = createEmptyBoard();
    expect(b).toHaveLength(8);
    expect(b.every(r => r.length === 8)).toBe(true);
    expect(b.flat()).toHaveLength(64);
    expect(b.flat().every(c => c === null)).toBe(true);
    expect(countOccupied(b)).toBe(0);
    expect(occupancyRatio(b)).toBe(0);
  });

  it('returns a fresh board each call (reset)', () => {
    const a = createEmptyBoard();
    const b = withCells(a, [{ row: 0, col: 0 }], 3);
    expect(createEmptyBoard()[0]![0]).toBeNull();
    expect(a).not.toBe(b);
  });

  it('validates boundaries', () => {
    expect(isInBounds(0, 0)).toBe(true);
    expect(isInBounds(7, 7)).toBe(true);
    expect(isInBounds(-1, 0)).toBe(false);
    expect(isInBounds(0, 8)).toBe(false);
    expect(isInBounds(8, 0)).toBe(false);
    expect(isInBounds(1.5, 2)).toBe(false);
    expect(isInBounds(NaN, 2)).toBe(false);
  });

  it('withCells is immutable and shares untouched rows', () => {
    const a = createEmptyBoard();
    const b = withCells(a, [{ row: 2, col: 3 }, { row: 2, col: 4 }], 5);
    expect(a[2]![3]).toBeNull();
    expect(b[2]![3]).toBe(5);
    expect(b[2]![4]).toBe(5);
    expect(b[0]).toBe(a[0]);
    expect(b[2]).not.toBe(a[2]);
  });

  it('tracks color and emptiness', () => {
    const b = withCells(createEmptyBoard(), [{ row: 1, col: 1 }], 6);
    expect(getCell(b, 1, 1)).toBe(6);
    expect(isCellEmpty(b, 1, 1)).toBe(false);
    expect(isCellEmpty(b, 0, 0)).toBe(true);
    expect(isCellEmpty(b, 9, 9)).toBe(false);
    expect(countOccupied(b)).toBe(1);
    expect(occupancyRatio(b)).toBe(1 / 64);
  });

  it('boardFromRows parses pictures and rejects bad sizes', () => {
    const b = boardFromRows(['3.......', '........', '........', '........', '........', '........', '........', '.......X']);
    expect(b[0]![0]).toBe(3);
    expect(b[7]![7]).toBe(0);
    expect(() => boardFromRows(['........'])).toThrow();
    expect(() => boardFromRows(Array(8).fill('...'))).toThrow();
  });
});
