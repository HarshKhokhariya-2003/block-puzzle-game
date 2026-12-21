import { boardFromRows, clearCompletedLines, createEmptyBoard, findCompleteLines, placeShape } from '../engine';
import { requireShape } from '../shapes/registry';
import { emptyRows, withRow } from './helpers';

describe('line clearing', () => {
  it('finds nothing on an empty or partial board', () => {
    expect(findCompleteLines(createEmptyBoard())).toEqual({ rows: [], cols: [] });
    const r = clearCompletedLines(boardFromRows(withRow(emptyRows(), 0, '1111111.')));
    expect(r.lineCount).toBe(0);
    expect(r.clearedCells).toHaveLength(0);
  });

  it('clears a horizontal line and keeps the rest of the board', () => {
    const rows = withRow(withRow(emptyRows(), 3, '11111111'), 5, '..2.....');
    const board = boardFromRows(rows);
    const r = clearCompletedLines(board);
    expect(r.clearedRows).toEqual([3]);
    expect(r.clearedCols).toEqual([]);
    expect(r.lineCount).toBe(1);
    expect(r.clearedCells).toHaveLength(8);
    expect(r.board[3]!.every(c => c === null)).toBe(true);
    expect(r.board[5]![2]).toBe(2);
    expect(board[3]!.every(c => c === 1)).toBe(true); // input untouched
  });

  it('clears a vertical line', () => {
    const rows = emptyRows().map(() => '....1...');
    const r = clearCompletedLines(boardFromRows(rows));
    expect(r.clearedCols).toEqual([4]);
    expect(r.clearedRows).toEqual([]);
    expect(r.clearedCells).toHaveLength(8);
    expect(r.board.flat().every(c => c === null)).toBe(true);
  });

  it('clears multiple simultaneous rows', () => {
    const rows = withRow(withRow(withRow(emptyRows(), 0, '11111111'), 1, '11111111'), 7, '11111111');
    const r = clearCompletedLines(boardFromRows(rows));
    expect(r.clearedRows).toEqual([0, 1, 7]);
    expect(r.lineCount).toBe(3);
    expect(r.clearedCells).toHaveLength(24);
  });

  it('intersecting row and column count as two lines but the shared cell is cleared once', () => {
    // Row 2 and column 5 both complete.
    const rows = emptyRows().map((_, r) => (r === 2 ? '11111111' : '.....1..'));
    const r = clearCompletedLines(boardFromRows(rows));
    expect(r.clearedRows).toEqual([2]);
    expect(r.clearedCols).toEqual([5]);
    expect(r.lineCount).toBe(2);
    expect(r.clearedCells).toHaveLength(15); // 8 + 8 - 1 shared
    const keys = r.clearedCells.map(c => `${c.row},${c.col}`);
    expect(new Set(keys).size).toBe(15);
    expect(r.board.flat().every(c => c === null)).toBe(true);
  });

  it('applies no gravity: blocks above a cleared row stay where they are', () => {
    const rows = withRow(withRow(emptyRows(), 1, '3.......'), 4, '11111111');
    rows[0] = '..5.....';
    const r = clearCompletedLines(boardFromRows(rows));
    expect(r.board[0]![2]).toBe(5);
    expect(r.board[1]![0]).toBe(3);
    expect(r.board[2]!.every(c => c === null)).toBe(true);
    expect(r.board[4]!.every(c => c === null)).toBe(true);
  });

  it('reports the previous color of each cleared cell', () => {
    const rows = withRow(emptyRows(), 6, '01234567');
    const r = clearCompletedLines(boardFromRows(rows));
    expect(r.clearedCells.map(c => c.color)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('a placement that completes a line is detected after placing', () => {
    const board = boardFromRows(withRow(emptyRows(), 0, '111.1111'));
    const p = placeShape(board, requireShape('dot_0'), 0, 3, 2);
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(clearCompletedLines(p.board).clearedRows).toEqual([0]);
  });

  it('clears an entire full board in one step', () => {
    const r = clearCompletedLines(boardFromRows(Array(8).fill('11111111')));
    expect(r.clearedRows).toHaveLength(8);
    expect(r.clearedCols).toHaveLength(8);
    expect(r.lineCount).toBe(16);
    expect(r.clearedCells).toHaveLength(64);
  });
});
