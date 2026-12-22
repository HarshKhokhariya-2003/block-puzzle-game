import React, { useMemo } from 'react';
import { Group, Path, Skia, type SkPath } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import type { Piece } from '../types/game.types';
import type { DragShared, SlotDragValues } from '../gestures/drag.types';
import { getBlockPalette } from './palette';
import type { Shape } from '../shapes/types';
import type { GameLayout } from '../layout/boardLayout';
import { gridToPixel } from '../layout/coordinateUtils';
import { colors } from '../../theme';
import { isHeldPiece } from '../gestures/pieceKey';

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

function usePreviewPath(shape: Shape, cell: number, gap: number): SkPath {
  return useMemo(() => {
    const builder = Skia.PathBuilder.Make();
    const inset = gap / 2 + cell * 0.06;
    const size = cell - inset * 2;
    const radius = size * 0.2;
    for (const [row, col] of shape.cells) {
      builder.addRRect(Skia.RRectXY(
        Skia.XYWHRect(col * cell + inset, row * cell + inset, size, size),
        radius, radius,
      ));
    }
    return builder.build();
  }, [shape, cell, gap]);
}

function PreviewMarks({ path, color, valid }: { path: SkPath; color: string; valid: boolean }) {
  const tint = valid ? color : colors.danger;
  return (
    <>
      <Path path={path} color={tint} opacity={valid ? 0.11 : 0.13} />
      <Path path={path} color={tint} style="stroke" strokeWidth={1.25} opacity={valid ? 0.50 : 0.64} />
    </>
  );
}

/** Inset grid marks share the piece's shape without its gloss, depth, or shadow. */
export const GhostPreview = React.memo(function GhostPreviewImpl({ preview, layout }: Props) {
  const path = usePreviewPath(preview.shape, layout.cell, layout.blockGap);
  const { x, y } = gridToPixel(layout, preview.row, preview.col);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <PreviewMarks path={path} color={getBlockPalette(preview.color).base} valid={preview.valid} />
    </Group>
  );
});

interface AnimatedProps {
  slot: number;
  pieceId: number;
  piece: Piece;
  values: SlotDragValues;
  shared: DragShared;
  cell: number;
  blockGap: number;
}

/** The guides move and cross-fade on the UI thread using a cached path for the whole shape. */
export const AnimatedGhost = React.memo(function AnimatedGhostImpl({ slot, pieceId, piece, values: v, shared, cell, blockGap }: AnimatedProps) {
  const path = usePreviewPath(piece.shape, cell, blockGap);
  const color = getBlockPalette(piece.color).base;
  const origin = useDerivedValue(() => {
    const g = shared.geometry.value;
    return [
      { translateX: g.boardX + g.boardPadding + v.snapCol.value * g.cell },
      { translateY: g.boardY + g.boardPadding + v.snapRow.value * g.cell },
    ];
  });
  const alpha = useDerivedValue(() =>
    isHeldPiece(slot, pieceId, shared.activeSlot.value, shared.hiddenKeys.value) ? v.previewAlpha.value : 0,
  );
  const validAlpha = useDerivedValue(() => alpha.value * v.previewValid.value);
  const invalidAlpha = useDerivedValue(() => alpha.value * (1 - v.previewValid.value));

  return (
    <Group transform={origin}>
      <Group opacity={validAlpha}><PreviewMarks path={path} color={color} valid /></Group>
      <Group opacity={invalidAlpha}><PreviewMarks path={path} color={color} valid={false} /></Group>
    </Group>
  );
});
