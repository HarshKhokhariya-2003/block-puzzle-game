/** Animation timings in ms. */
export const timings = { fast: 120, base: 220, slow: 420, splash: 900 } as const;

/** Reanimated spring presets. */
export const springs = {
  press: { damping: 15, stiffness: 300, mass: 1 },
  release: { damping: 12, stiffness: 260, mass: 1 },
  pop: { damping: 11, stiffness: 140, mass: 1 },
  bounce: { damping: 8, stiffness: 220, mass: 0.8 },
} as const;

/** Proportions that define how the board and blocks look. Shared by rendering and layout. */
export const boardTokens = {
  /** Board inner padding as a share of the board size. */
  paddingRatio: 0.03,
  /** Board outer corner radius as a share of the board size. */
  radiusRatio: 0.045,
  /** Gap between neighbouring blocks as a share of the cell pitch. */
  gapRatio: 0.08,
  minGap: 2,
} as const;

export const blockTokens = {
  /** Corner radius as a share of block size. */
  radiusRatio: 0.22,
  /** Visible darker bottom edge as a share of block size. */
  depthRatio: 0.1,
  /** Inner border width as a share of block size. */
  borderRatio: 0.035,
} as const;
