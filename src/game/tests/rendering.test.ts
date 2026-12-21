import { SLOT_FILL, computeBoardGeometry, computeGameLayout } from '../layout/boardLayout';
import { cellOrigin, gridToPixel, pixelToGrid } from '../layout/coordinateUtils';
import { computeTrayLayout, fitShapeInSlot } from '../layout/trayLayout';
import { SIMPLE_LOOK, blockMetrics, occupiedCells } from '../rendering/renderingUtils';
import { BOARD_PRESETS } from '../rendering/devPresets';
import { SHAPES } from '../shapes/registry';
import { boardFromRows, createEmptyBoard, withCells } from '../engine';

const DEVICES: Array<[string, number, number, number, number]> = [
  ['small Android 320x568', 320, 568, 24, 0],
  ['older Android 360x640', 360, 640, 24, 48],
  ['iPhone SE 375x667', 375, 667, 20, 0],
  ['iPhone 15 393x852', 393, 852, 59, 34],
  ['Pixel 412x915', 412, 915, 36, 24],
  ['iPhone Pro Max 430x932', 430, 932, 59, 34],
  ['tablet 768x1024', 768, 1024, 24, 0],
  ['very short 360x500', 360, 500, 24, 0],
];
const layoutFor = (w: number, h: number, t: number, b: number) =>
  computeGameLayout({ width: w, height: h, insetTop: t, insetBottom: b });

describe.each(DEVICES)('board geometry on %s', (_n, w, h, t, b) => {
  const layout = layoutFor(w, h, t, b);
  const cells = computeBoardGeometry(layout);

  it('has exactly 64 cells in row-major order, one per (row, col)', () => {
    expect(cells).toHaveLength(64);
    cells.forEach((c, i) => expect([c.row, c.col]).toEqual([Math.floor(i / 8), i % 8]));
    expect(new Set(cells.map(c => `${c.row},${c.col}`)).size).toBe(64);
  });

  it('keeps every block inside the board and never overlaps neighbours', () => {
    for (const c of cells) {
      expect(c.x).toBeGreaterThanOrEqual(layout.boardPadding);
      expect(c.y).toBeGreaterThanOrEqual(layout.boardPadding);
      expect(c.x + c.size).toBeLessThanOrEqual(layout.boardSize - layout.boardPadding + 1e-6);
      expect(c.y + c.size).toBeLessThanOrEqual(layout.boardSize - layout.boardPadding + 1e-6);
      expect(c.size).toBeGreaterThan(0);
    }
    const a = cells[0]!;
    const right = cells[1]!;
    const below = cells[8]!;
    expect(right.x - (a.x + a.size)).toBeCloseTo(layout.blockGap, 6);
    expect(below.y - (a.y + a.size)).toBeCloseTo(layout.blockGap, 6);
  });

  it('is a square that fits the screen without clipping or overlap', () => {
    expect(layout.boardSize).toBeLessThanOrEqual(w - layout.margin * 2);
    expect(t + layout.headerHeight + layout.gap + layout.boardSize + layout.gap + layout.trayHeight + b).toBeLessThanOrEqual(h + 1e-6);
  });

  it('fits every registered shape inside its tray slot, centered, at a consistent size', () => {
    const slots = computeTrayLayout(layout);
    expect(slots).toHaveLength(3);
    expect(slots[2]!.x + slots[2]!.width).toBeCloseTo(layout.slotWidth * 3, 6);
    for (const slot of slots) {
      for (const shape of SHAPES) {
        const f = fitShapeInSlot(shape, slot, layout.trayCell);
        expect(f.x).toBeGreaterThanOrEqual(slot.x);
        expect(f.y).toBeGreaterThanOrEqual(slot.y);
        expect(f.x + f.width).toBeLessThanOrEqual(slot.x + slot.width + 1e-6);
        expect(f.y + f.height).toBeLessThanOrEqual(slot.y + slot.height + 1e-6);
        expect(f.width).toBeLessThanOrEqual(slot.width * SLOT_FILL + 1e-6);
        expect(f.height).toBeLessThanOrEqual(slot.height * SLOT_FILL + 1e-6);
        expect(f.x - slot.x).toBeCloseTo(slot.x + slot.width - (f.x + f.width), 6); // centered horizontally
        expect(f.y - slot.y).toBeCloseTo(slot.y + slot.height - (f.y + f.height), 6); // centered vertically
        expect(f.cell).toBeCloseTo(layout.trayCell, 6); // no shape needed shrinking => consistent sizing
      }
    }
  });
});

describe('coordinate utils', () => {
  const layout = layoutFor(393, 852, 59, 34);

  it('round-trips every grid cell through pixels', () => {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const { x, y } = gridToPixel(layout, r, c);
        expect(pixelToGrid(layout, x + 0.01, y + 0.01)).toEqual({ row: r, col: c });
        expect(pixelToGrid(layout, x + layout.cell / 2, y + layout.cell / 2)).toEqual({ row: r, col: c });
        expect(pixelToGrid(layout, x + layout.cell - 0.01, y + layout.cell - 0.01)).toEqual({ row: r, col: c });
      }
    }
  });

  it('returns null outside the grid', () => {
    expect(pixelToGrid(layout, -5, 10)).toBeNull();
    expect(pixelToGrid(layout, layout.boardPadding - 1, layout.boardPadding + 5)).toBeNull();
    expect(pixelToGrid(layout, layout.boardSize, layout.boardSize)).toBeNull();
    expect(pixelToGrid(layout, layout.boardPadding + layout.cell * 8 + 1, 50)).toBeNull();
  });

  it('ghost preview cells land exactly on the board cells they cover', () => {
    const geometry = computeBoardGeometry(layout);
    for (const shape of SHAPES) {
      const anchorRow = 8 - shape.height;
      const anchorCol = 8 - shape.width; // bottom-right-most legal anchor: worst case for drift
      for (const [dr, dc] of shape.cells) {
        const ghost = cellOrigin(layout, anchorRow + dr, anchorCol + dc);
        const real = geometry[(anchorRow + dr) * 8 + (anchorCol + dc)]!;
        expect(ghost.x).toBeCloseTo(real.x, 9);
        expect(ghost.y).toBeCloseTo(real.y, 9);
      }
    }
  });
});

describe('occupied and empty cells', () => {
  it('lists exactly the occupied cells with their colors', () => {
    expect(occupiedCells(createEmptyBoard())).toEqual([]);
    const b = withCells(withCells(createEmptyBoard(), [{ row: 0, col: 0 }, { row: 7, col: 7 }], 3), [{ row: 2, col: 5 }], 6);
    expect(occupiedCells(b)).toEqual([
      { row: 0, col: 0, color: 3 },
      { row: 2, col: 5, color: 6 },
      { row: 7, col: 7, color: 3 },
    ]);
    // color 0 is a real color and must not be mistaken for "empty"
    expect(occupiedCells(boardFromRows(['0.......', ...Array(7).fill('........')]))).toEqual([{ row: 0, col: 0, color: 0 }]);
  });

  it('dev presets produce valid 8x8 boards with the expected occupancy', () => {
    const counts: Record<string, number> = { empty: 0, checker: 32, rainbow: 64, half: 32, holes: 48, full: 64 };
    for (const p of BOARD_PRESETS) {
      const b = p.build();
      expect(b).toHaveLength(8);
      expect(b.every(r => r.length === 8)).toBe(true);
      expect(occupiedCells(b)).toHaveLength(counts[p.id]!);
      expect(occupiedCells(b).every(c => c.color >= 0 && c.color < 8)).toBe(true);
    }
  });
});

describe('block look metrics', () => {
  it('derives radius, depth, border from the size by default', () => {
    const m = blockMetrics(40);
    expect(m.radius).toBeCloseTo(40 * 0.22);
    expect(m.depth + m.faceHeight).toBeCloseTo(40);
    expect(m.borderWidth).toBeGreaterThan(0);
    expect([m.highlight, m.shadow, m.scale]).toEqual([1, 1, 1]);
  });

  it('honours overrides and clamps intensities to 0..1', () => {
    const m = blockMetrics(40, { radius: 5, borderWidth: 0, highlight: 3, shadow: -2, scale: 1.2 });
    expect(m).toMatchObject({ radius: 5, borderWidth: 0, highlight: 1, shadow: 0, scale: 1.2 });
  });

  it('low-effects look removes gloss and shadow', () => {
    const m = blockMetrics(40, SIMPLE_LOOK);
    expect([m.highlight, m.shadow]).toEqual([0, 0]);
  });
});
