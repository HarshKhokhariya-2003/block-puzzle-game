/* eslint-disable no-bitwise */

export interface Rng {
  /** Uniform float in [0, 1). */
  next(): number;
  /** Uniform integer in [0, max). */
  int(max: number): number;
  /** Current internal state; pass to createRng to resume the same sequence. */
  state(): number;
}

/** Mulberry32: tiny, fast, deterministic. The state is a single uint32. */
export function createRng(seedOrState: number): Rng {
  let a = seedOrState >>> 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, int: max => Math.floor(next() * max), state: () => a };
}

/** Stable 32-bit hash of a string (e.g. a date for the daily challenge). */
export function seedFromString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
