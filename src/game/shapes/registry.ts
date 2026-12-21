import type { Shape, ShapeCell, SizeCategory } from './types';

interface Family {
  readonly name: string;
  /** ASCII art, 'X' = block. Rotation 0 is the art exactly as drawn. */
  readonly art: readonly string[];
  readonly size: SizeCategory;
  readonly weight: number;
  /** Also generate the mirror image (for chiral shapes like L/J and S/Z). */
  readonly mirror?: boolean;
}

const FAMILIES: readonly Family[] = [
  { name: 'dot', art: ['X'], size: 'small', weight: 0.5 },
  { name: 'line2', art: ['XX'], size: 'small', weight: 1.0 },
  { name: 'line3', art: ['XXX'], size: 'small', weight: 1.0 },
  { name: 'line4', art: ['XXXX'], size: 'medium', weight: 0.8 },
  { name: 'line5', art: ['XXXXX'], size: 'large', weight: 0.6 },
  { name: 'sq2', art: ['XX', 'XX'], size: 'medium', weight: 1.0 },
  { name: 'sq3', art: ['XXX', 'XXX', 'XXX'], size: 'large', weight: 0.35 },
  { name: 'corner3', art: ['XX', 'X.'], size: 'small', weight: 1.1 },
  { name: 'L5', art: ['X..', 'X..', 'XXX'], size: 'large', weight: 0.5 },
  { name: 'L4', art: ['X.', 'X.', 'XX'], size: 'medium', weight: 0.8, mirror: true },
  { name: 'T4', art: ['XXX', '.X.'], size: 'medium', weight: 0.8 },
  { name: 'S4', art: ['.XX', 'XX.'], size: 'medium', weight: 0.7, mirror: true },
  { name: 'plus', art: ['.X.', 'XXX', '.X.'], size: 'large', weight: 0.4 },
  { name: 'stair', art: ['X..', 'XX.', 'XXX'], size: 'large', weight: 0.35 },
  { name: 'rect2x3', art: ['XXX', 'XXX'], size: 'large', weight: 0.5 },
  { name: 'T5', art: ['XXX', '.X.', '.X.'], size: 'large', weight: 0.35 },
];

type Mutable = [number, number][];

function parse(art: readonly string[]): Mutable {
  const cells: Mutable = [];
  art.forEach((line, r) => {
    for (let c = 0; c < line.length; c++) if (line[c] === 'X') cells.push([r, c]);
  });
  return cells;
}

function bounds(cells: Mutable): { h: number; w: number } {
  let h = 0;
  let w = 0;
  for (const [r, c] of cells) {
    if (r + 1 > h) h = r + 1;
    if (c + 1 > w) w = c + 1;
  }
  return { h, w };
}

function normalize(cells: Mutable): Mutable {
  let minR = Infinity;
  let minC = Infinity;
  for (const [r, c] of cells) {
    if (r < minR) minR = r;
    if (c < minC) minC = c;
  }
  return cells
    .map(([r, c]): [number, number] => [r - minR, c - minC])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/** Rotate 90 degrees clockwise. */
function rotate(cells: Mutable): Mutable {
  const { h } = bounds(cells);
  return normalize(cells.map(([r, c]): [number, number] => [c, h - 1 - r]));
}

function mirror(cells: Mutable): Mutable {
  const { w } = bounds(cells);
  return normalize(cells.map(([r, c]): [number, number] => [r, w - 1 - c]));
}

function buildShapes(): readonly Shape[] {
  const out: Shape[] = [];
  const seen = new Set<string>();
  for (const f of FAMILIES) {
    const bases: [Mutable, string][] = [[normalize(parse(f.art)), '']];
    if (f.mirror) bases.push([mirror(normalize(parse(f.art))), 'm']);
    for (const [base, suffix] of bases) {
      let cur = base;
      for (const rot of [0, 90, 180, 270]) {
        const key = cur.map(([r, c]) => `${r},${c}`).join(';');
        if (!seen.has(key)) {
          seen.add(key);
          const { h, w } = bounds(cur);
          const cells: ShapeCell[] = cur.map(([r, c]) => [r, c] as const);
          out.push({
            id: `${f.name}_${rot}${suffix}`,
            cells,
            width: w,
            height: h,
            blockCount: cells.length,
            size: f.size,
            weight: f.weight,
          });
        }
        cur = rotate(cur);
      }
    }
  }
  return out;
}

/** Every fixed-orientation shape in the game. */
export const SHAPES: readonly Shape[] = buildShapes();

const BY_ID: ReadonlyMap<string, Shape> = new Map(SHAPES.map(s => [s.id, s]));

export function getShapeById(id: string): Shape | undefined {
  return BY_ID.get(id);
}

/** Like getShapeById but throws on an unknown id (programmer error / corrupt save). */
export function requireShape(id: string): Shape {
  const s = BY_ID.get(id);
  if (!s) throw new Error(`Unknown shape id: ${id}`);
  return s;
}
