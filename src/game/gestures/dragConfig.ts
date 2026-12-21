/** Tunable feel of the drag interaction. Distances are expressed in board cells so they scale with the screen. */
export interface DragConfig {
  /** Gap between the bottom of the floating piece and the finger, in board cells. */
  readonly liftCells: number;
  /** Lower bound of that gap in dp, so small boards still clear the fingertip. */
  readonly minLiftPx: number;
  /** Extra distance (in cells) beyond the half-cell boundary before the snapped cell changes. Prevents flicker. */
  readonly hysteresis: number;
  /** How far (in cells) outside the board a piece may be and still snap to the nearest edge anchor. */
  readonly edgeTolerance: number;
  /** 0..1 share of the distance to the snapped cell the floating piece is pulled while a valid preview shows. */
  readonly magnetStrength: number;
}

export const defaultDragConfig: DragConfig = {
  liftCells: 1.1,
  minLiftPx: 36,
  hysteresis: 0.14,
  edgeTolerance: 0.7,
  magnetStrength: 0.35,
};

export function createDragConfig(overrides: Partial<DragConfig> = {}): DragConfig {
  return { ...defaultDragConfig, ...overrides };
}
