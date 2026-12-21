import type { SharedValue } from 'react-native-reanimated';
import type { AnimationConfig } from '../animations/animationConfig';
import type { DragConfig } from './dragConfig';

/** Lifecycle of the (single) drag interaction. Numeric so it can live in a shared value. */
export const DragPhase = {
  Idle: 0,
  PickingUp: 1,
  Dragging: 2,
  ValidPreview: 3,
  InvalidPreview: 4,
  Placing: 5,
  Returning: 6,
  Clearing: 7,
  GameOver: 8,
} as const;
export type DragPhaseValue = (typeof DragPhase)[keyof typeof DragPhase];

/** Per tray slot: code per anchor (row * 8 + col). -1 = cannot place; >= 0 = completed-line mask. */
export type PlacementTable = number[];

/** Everything the UI thread needs to know about one tray slot (plain data, copied to the UI thread). */
export interface SlotGeometry {
  readonly present: boolean;
  /** Identity key of the tray piece in this slot (-1 when empty), see `pieceKey`. */
  readonly pieceKey: number;
  /** Shape size in cells. */
  readonly cols: number;
  readonly rows: number;
  /** Center of the tray piece (overlay coordinates). */
  readonly trayCenterX: number;
  readonly trayCenterY: number;
  /** Scale of the tray piece relative to board size (trayCell / cell). */
  readonly trayScale: number;
  /** Top-left of the slot touch area in overlay coordinates (finger = origin + event.x/y). */
  readonly originX: number;
  readonly originY: number;
}

export interface DragGeometry {
  readonly boardX: number;
  readonly boardY: number;
  readonly boardPadding: number;
  readonly cell: number;
  readonly lift: number;
  readonly slots: ReadonlyArray<SlotGeometry>;
}

/** Shared values that belong to one tray slot's floating piece. */
export interface SlotDragValues {
  readonly fingerX: SharedValue<number>;
  readonly fingerY: SharedValue<number>;
  /** 0 = sits in the tray, 1 = held above the finger. */
  readonly pickup: SharedValue<number>;
  /** 0 = tray size, 1 = board size. */
  readonly grow: SharedValue<number>;
  /** 0..1 pull toward the snapped cell. */
  readonly magnet: SharedValue<number>;
  readonly snapRow: SharedValue<number>;
  readonly snapCol: SharedValue<number>;
  readonly previewAlpha: SharedValue<number>;
  /** 1 = valid look, 0 = invalid look. */
  readonly previewValid: SharedValue<number>;
  /** 1 while this slot's preview is on the board; used to recalculate only when the snapped cell changes. */
  readonly previewOn: SharedValue<number>;
  readonly shakeX: SharedValue<number>;
  /** Landing bounce multiplier, 1 at rest. */
  readonly landScale: SharedValue<number>;
  readonly floatOpacity: SharedValue<number>;
}

/** State shared by all slots. */
export interface DragShared {
  readonly phase: SharedValue<number>;
  /** Slot being dragged, -1 when none. Also hides that piece in the tray. */
  readonly activeSlot: SharedValue<number>;
  /** Mirrors "the game accepts moves" (engine phase is ready). */
  readonly enabled: SharedValue<boolean>;
  /** Bit i set: slot i's floating copy shows the same piece as the tray, so it may be picked up. */
  readonly floatReady: SharedValue<number>;
  /** Per slot: key of the tray piece that is drawn empty (being dragged, or already placed); -1 for none. */
  readonly hiddenKeys: SharedValue<number[]>;
  /** False when reduced motion is on: animations jump to their end value. */
  readonly motion: SharedValue<boolean>;
  /** Completed-line prediction, rows in bits 0..7 and columns in bits 8..15. */
  readonly lineMask: SharedValue<number>;
  readonly lineAlpha: SharedValue<number>;
  readonly geometry: SharedValue<DragGeometry>;
  readonly tables: SharedValue<PlacementTable[]>;
}

export interface DragSettings {
  readonly drag: DragConfig;
  readonly anim: AnimationConfig;
}

export interface SnapResult {
  readonly row: number;
  readonly col: number;
  /** True when the anchor is on the board (after edge snapping). */
  readonly inside: boolean;
}
