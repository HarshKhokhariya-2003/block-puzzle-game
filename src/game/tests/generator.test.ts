import { COLOR_COUNT, TRAY_SIZE, createNewGame, createRng, createEmptyBoard, generateTray, difficultyFor, hasLegalPosition, seedFromString, boardFromRows, pickWeighted } from '../engine';
import { SHAPES } from '../shapes/registry';
import { emptyRows, withRow } from './helpers';

const ids = (t: { shape: { id: string } }[]) => t.map(p => p.shape.id);

describe('seeded random', () => {
  it('is deterministic and resumable from its state', () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());
    expect(seqA).toEqual(seqB);
    const resumed = createRng(a.state());
    expect(resumed.next()).toBe(a.next());
    expect(seqA.every(v => v >= 0 && v < 1)).toBe(true);
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });

  it('int stays in range and seedFromString is stable', () => {
    const r = createRng(7);
    for (let i = 0; i < 200; i++) {
      const v = r.int(5);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(5);
    }
    expect(seedFromString('2026-12-19')).toBe(seedFromString('2026-12-19'));
    expect(seedFromString('2026-12-19')).not.toBe(seedFromString('2026-12-20'));
  });

  it('pickWeighted respects weights and zero totals', () => {
    const rng = createRng(3);
    const counts = { a: 0, b: 0 };
    for (let i = 0; i < 1000; i++) counts[pickWeighted(['a', 'b'] as const, [9, 1], rng)]++;
    expect(counts.a).toBeGreaterThan(counts.b * 4);
    expect(['a', 'b']).toContain(pickWeighted(['a', 'b'], [0, 0], rng));
  });
});

describe('tray generation', () => {
  const base = { board: createEmptyBoard(), score: 0, recentShapeIds: [] as string[] };

  it('deals exactly three valid pieces with valid colors', () => {
    const t = generateTray({ ...base, rng: createRng(1) });
    expect(t).toHaveLength(TRAY_SIZE);
    for (const p of t) {
      expect(SHAPES).toContain(p.shape);
      expect(p.color).toBeGreaterThanOrEqual(0);
      expect(p.color).toBeLessThan(COLOR_COUNT);
    }
  });

  it('same seed gives the same tray; different seeds vary', () => {
    const a = generateTray({ ...base, rng: createRng(99) });
    const b = generateTray({ ...base, rng: createRng(99) });
    expect(a).toEqual(b);
    const variety = new Set<string>();
    for (let s = 0; s < 30; s++) variety.add(ids(generateTray({ ...base, rng: createRng(s) })).join('|'));
    expect(variety.size).toBeGreaterThan(15);
  });

  it('never deals three large shapes', () => {
    for (let s = 0; s < 400; s++) {
      const t = generateTray({ ...base, score: 5000, rng: createRng(s) });
      expect(t.every(p => p.shape.size === 'large')).toBe(false);
    }
  });

  it('introduces more large shapes as the score rises', () => {
    const frac = (score: number) => {
      let large = 0;
      let total = 0;
      for (let s = 0; s < 300; s++) {
        for (const p of generateTray({ ...base, score, rng: createRng(s) })) {
          total++;
          if (p.shape.size === 'large') large++;
        }
      }
      return large / total;
    };
    expect(frac(5000)).toBeGreaterThan(frac(0) * 1.5);
    expect(difficultyFor(0)).toBe(0);
    expect(difficultyFor(1250)).toBeCloseTo(0.5);
    expect(difficultyFor(1e9)).toBe(1);
  });

  it('reduces repetition of recently dealt shapes', () => {
    const recent = SHAPES.filter(s => s.size === 'small').map(s => s.id);
    const rate = (r: string[]) => {
      let hit = 0;
      let total = 0;
      for (let s = 0; s < 300; s++) {
        for (const p of generateTray({ ...base, recentShapeIds: r, rng: createRng(s) })) {
          total++;
          if (recent.includes(p.shape.id)) hit++;
        }
      }
      return hit / total;
    };
    expect(rate(recent)).toBeLessThan(rate([]));
  });

  it('early game always includes a piece that fits, even on a nearly full board', () => {
    // Only a single hole at (3,3): only the dot fits.
    const rows = Array(8).fill('11111111');
    const board = boardFromRows(withRow(rows, 3, '111.1111'));
    for (let s = 0; s < 60; s++) {
      const t = generateTray({ board, score: 0, rng: createRng(s), recentShapeIds: [] });
      expect(t.some(p => hasLegalPosition(board, p.shape))).toBe(true);
    }
  });

  it('is board-aware: on a crowded board the tray fits more often than chance', () => {
    const rows = emptyRows().map(() => '1111....'); // left half full, right half open
    const board = boardFromRows(rows);
    let fitting = 0;
    let total = 0;
    for (let s = 0; s < 200; s++) {
      for (const p of generateTray({ board, score: 3000, rng: createRng(s), recentShapeIds: [] })) {
        total++;
        if (hasLegalPosition(board, p.shape)) fitting++;
      }
    }
    const fitShare = SHAPES.filter(sh => hasLegalPosition(board, sh)).length / SHAPES.length;
    expect(fitting / total).toBeGreaterThan(fitShare);
  });

  it('does not guarantee playability in the late game', () => {
    const board = boardFromRows(withRow(Array(8).fill('11111111'), 3, '111.1111'));
    let unplayable = 0;
    for (let s = 0; s < 300; s++) {
      const t = generateTray({ board, score: 99999, rng: createRng(s), recentShapeIds: [] });
      if (!t.some(p => hasLegalPosition(board, p.shape))) unplayable++;
    }
    expect(unplayable).toBeGreaterThan(0);
  });

  it('createNewGame deals a playable first tray deterministically', () => {
    const a = createNewGame(5);
    const b = createNewGame(5);
    expect(a).toEqual(b);
    expect(a.tray.filter(Boolean)).toHaveLength(3);
    expect(a.trayCount).toBe(1);
    expect(a.recentShapeIds).toHaveLength(3);
  });
});
