/** Size category used by the generator to balance trays. */
export type SizeCategory = 'small' | 'medium' | 'large';

/** [rowOffset, colOffset] relative to the shape's top-left bounding-box corner. */
export type ShapeCell = readonly [row: number, col: number];

/** A fixed-orientation block shape. Shapes are never rotated or flipped during play. */
export interface Shape {
  readonly id: string;
  readonly cells: ReadonlyArray<ShapeCell>;
  readonly width: number;
  readonly height: number;
  readonly blockCount: number;
  readonly size: SizeCategory;
  /** Base generation weight; the generator scales it by difficulty and board state. */
  readonly weight: number;
}
