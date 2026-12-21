import React from 'react';
import type { Shape } from '../shapes/types';
import { Block } from './BlockRenderer';
import type { BlockLook } from './renderingUtils';

interface Props extends BlockLook {
  shape: Shape;
  colorIndex: number;
  /** Top-left of the shape's bounding box in canvas pixels. */
  x: number;
  y: number;
  /** Cell pitch to draw at. */
  cell: number;
  /** Gap between blocks inside one cell pitch. */
  gap: number;
  opacity?: number;
}

/** Draws a shape from its actual cell coordinates. Reused by the tray and (later) drag previews. */
export const ShapeRenderer = React.memo(function ShapeRendererImpl({
  shape,
  colorIndex,
  x,
  y,
  cell,
  gap,
  opacity,
  ...look
}: Props) {
  return (
    <>
      {shape.cells.map(([dr, dc]) => (
        <Block
          key={`${dr},${dc}`}
          x={x + dc * cell + gap / 2}
          y={y + dr * cell + gap / 2}
          size={cell - gap}
          colorIndex={colorIndex}
          opacity={opacity}
          {...look}
        />
      ))}
    </>
  );
});
