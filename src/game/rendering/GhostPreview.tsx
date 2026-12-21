/* eslint-disable no-bitwise */
import React from 'react';
import { Group, RoundedRect } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import type { Piece } from '../types/game.types';
import type { DragShared, SlotDragValues } from '../gestures/drag.types';
import { getBlockPalette } from './palette';
import type { Shape } from '../shapes/types';
import type { GameLayout } from '../layout/boardLayout';
import { cellOrigin } from '../layout/coordinateUtils';
import { Block } from './BlockRenderer';
import { colors } from '../../theme';

export interface PreviewState {
  readonly shape: Shape;
  readonly color: number;
  /** Grid anchor (top-left of the shape's bounding box). May be off-board while invalid. */
  readonly row: number;
  readonly col: number;
  readonly valid: boolean;
}

interface Props {
  preview: PreviewState;
  layout: Pick<GameLayout, 'boardPadding' | 'cell' | 'blockGap' | 'blockSize'>;
}

/**
 * Placement preview drawn over the board using the same block design and the same
 * grid->pixel conversion as real blocks, so it lines up exactly.
 * Valid: the piece's own color, translucent. Invalid: faded with a muted red tint.
 */
export const GhostPreview = React.memo(function GhostPreviewImpl({ preview, layout }: Props) {
  const { blockSize } = layout;
  return (
    <Group>
      {preview.shape.cells.map(([dr, dc]) => {
        const { x, y } = cellOrigin(layout, preview.row + dr, preview.col + dc);
        return (
          <Group key={`${dr},${dc}`}>
            <Block
              x={x}
              y={y}
              size={blockSize}
              colorIndex={preview.color}
              opacity={preview.valid ? 0.55 : 0.3}
              shadow={0}
              highlight={preview.valid ? 0.6 : 0.2}
            />
            {!preview.valid && (
              <RoundedRect
                x={x}
                y={y}
                width={blockSize}
                height={blockSize}
                r={blockSize * 0.22}
                color={`${colors.danger}66`}
              />
            )}
          </Group>
        );
      })}
    </Group>
  );
});

interface AnimatedProps {
  slot: number;
  piece: Piece;
  values: SlotDragValues;
  shared: DragShared;
  cell: number;
  blockGap: number;
}

/**
 * Drag-time ghost. Same Block design and same grid math as real blocks (cells are drawn at
 * dr*cell/dc*cell from the snapped cell's pitch origin), driven entirely by shared values:
 * the snapped cell moves the group, the 80ms fades cross-blend the valid and invalid looks.
 * Valid: the piece's color, translucent, with a soft glow. Invalid: muted red, fainter.
 */
export const AnimatedGhost = React.memo(function AnimatedGhostImpl({ slot, piece, values: v, shared, cell, blockGap }: AnimatedProps) {
  const origin = useDerivedValue(() => {
    const g = shared.geometry.value;
    return [
      { translateX: g.boardX + g.boardPadding + v.snapCol.value * g.cell },
      { translateY: g.boardY + g.boardPadding + v.snapRow.value * g.cell },
    ];
  });
  const ready = (): number => {
    'worklet';
    return (shared.floatReady.value >> slot) & 1;
  };
  const validAlpha = useDerivedValue(() => v.previewAlpha.value * v.previewValid.value * ready());
  const invalidAlpha = useDerivedValue(() => v.previewAlpha.value * (1 - v.previewValid.value) * ready());
  const size = cell - blockGap;
  const r = size * 0.22;
  const glow = getBlockPalette(piece.color).base;
  return (
    <Group transform={origin}>
      <Group opacity={validAlpha}>
        {piece.shape.cells.map(([dr, dc]) => (
          <RoundedRect
            key={`g${dr},${dc}`}
            x={dc * cell + blockGap / 2 - 3}
            y={dr * cell + blockGap / 2 - 3}
            width={size + 6}
            height={size + 6}
            r={r + 3}
            color={glow}
            opacity={0.22}
          />
        ))}
        {piece.shape.cells.map(([dr, dc]) => (
          <Block
            key={`v${dr},${dc}`}
            x={dc * cell + blockGap / 2}
            y={dr * cell + blockGap / 2}
            size={size}
            colorIndex={piece.color}
            opacity={0.6}
            shadow={0}
            highlight={0.6}
          />
        ))}
      </Group>
      <Group opacity={invalidAlpha}>
        {piece.shape.cells.map(([dr, dc]) => {
          const x = dc * cell + blockGap / 2;
          const y = dr * cell + blockGap / 2;
          return (
            <Group key={`i${dr},${dc}`}>
              <Block x={x} y={y} size={size} colorIndex={piece.color} opacity={0.28} shadow={0} highlight={0.2} />
              <RoundedRect x={x} y={y} width={size} height={size} r={r} color={`${colors.danger}66`} />
            </Group>
          );
        })}
      </Group>
    </Group>
  );
});
