/** Reusable, overridable animation configuration for the drag-and-drop interaction. */
export interface AnimationConfig {
  /** Tray -> finger position blend and elevation fade-in (ms). */
  readonly pickupMs: number;
  /** Tray size -> board size scaling (ms). */
  readonly growMs: number;
  /** Snap into the target cell on a valid release (ms). */
  readonly placeMs: number;
  /** Fly back to the tray after an invalid release (ms). */
  readonly returnMs: number;
  /** Ghost preview fade in/out (ms). */
  readonly previewFadeMs: number;
  /** Landing scale bounce (ms, whole up-and-down). */
  readonly landBounceMs: number;
  /** Total horizontal shake on an invalid release (ms). */
  readonly shakeMs: number;
  /** Shake amplitude as a share of the board cell size. */
  readonly shakeAmplitude: number;
  /** Peak scale of the landing bounce. */
  readonly landBounceScale: number;
  /** Input lock after a placement that cleared lines (ms). */
  readonly clearLockMs: number;
  /** Fade of the line-clear / prediction glow (ms). */
  readonly lineFadeMs: number;
}

export const defaultAnimationConfig: AnimationConfig = {
  pickupMs: 120,
  growMs: 150,
  placeMs: 100,
  returnMs: 220,
  previewFadeMs: 80,
  landBounceMs: 160,
  shakeMs: 180,
  shakeAmplitude: 0.14,
  landBounceScale: 1.08,
  clearLockMs: 160,
  lineFadeMs: 120,
};

export function createAnimationConfig(overrides: Partial<AnimationConfig> = {}): AnimationConfig {
  return { ...defaultAnimationConfig, ...overrides };
}
