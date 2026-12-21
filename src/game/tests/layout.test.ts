import { computeGameLayout } from '../layout/boardLayout';
import { BLOCK_PALETTES, getBlockPalette } from '../rendering/palette';
import { darken, lighten, withAlpha } from '../../utils/color';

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

describe('game layout', () => {
  it.each(DEVICES)('%s: board is square, fits horizontally and vertically, tray never clips', (_n, width, height, insetTop, insetBottom) => {
    const l = computeGameLayout({ width, height, insetTop, insetBottom });
    expect(l.boardSize).toBeGreaterThan(0);
    expect(l.boardSize).toBeLessThanOrEqual(width - l.margin * 2);
    expect(insetTop + l.headerHeight + l.gap + l.boardSize + l.gap + l.trayHeight + insetBottom).toBeLessThanOrEqual(height + 0.001);
    // grid fits inside the board
    expect(l.cell * 8 + l.boardPadding * 2).toBeCloseTo(l.boardSize, 5);
    // the biggest possible piece (5 cells) fits its slot
    expect(l.trayCell * 5).toBeLessThanOrEqual(l.slotWidth);
    expect(l.trayCell * 5).toBeLessThanOrEqual(l.trayHeight);
    expect(l.trayCell).toBeLessThanOrEqual(l.cell);
    expect(l.slotWidth * 3 + l.margin * 2).toBeCloseTo(width, 5);
  });

  it('board is the dominant element on a normal phone', () => {
    const l = computeGameLayout({ width: 393, height: 852, insetTop: 59, insetBottom: 34 });
    expect(l.boardSize).toBe(Math.floor(393 - l.margin * 2));
    expect(l.boardSize).toBeGreaterThan(330);
  });
});

describe('palette and color utils', () => {
  it('provides 8 distinct block palettes and wraps indices', () => {
    expect(BLOCK_PALETTES).toHaveLength(8);
    expect(new Set(BLOCK_PALETTES.map(p => p.base)).size).toBe(8);
    expect(getBlockPalette(8)).toBe(getBlockPalette(0));
    expect(getBlockPalette(-1)).toBe(getBlockPalette(7));
  });

  it('lighten/darken/withAlpha behave', () => {
    expect(lighten('#000000', 1)).toBe('#ffffff');
    expect(darken('#ffffff', 1)).toBe('#000000');
    expect(lighten('#336699', 0)).toBe('#336699');
    expect(withAlpha('#ff0000', 0.5)).toBe('rgba(255, 0, 0, 0.5)');
    expect(lighten('#f00', 0)).toBe('#ff0000');
  });
});
