import React from 'react';
import { Group, RoundedRect } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import type { Piece } from '../types/game.types';
import type { DragShared, SlotDragValues, SlotGeometry } from '../gestures/drag.types';
import { floatingCenter } from '../gestures/dragMath';
import { ShapeRenderer } from './ShapeRenderer';
import { SIMPLE_LOOK } from './renderingUtils';
import { blockTokens } from '../../theme/gameTokens';
import { isHeldPiece } from '../gestures/pieceKey';

interface Props {
  slot: number;
  pieceId: number;
  piece: Piece;
  values: SlotDragValues;
  shared: DragShared;
  trayGeometry: SlotGeometry;
  /** Board cell pitch and block gap: the piece is drawn at board size and scaled down while in the tray. */
  cell: number;
  blockGap: number;
  /** Low-effects mode: no gloss and no elevation shadow. */
  simple?: boolean;
}

/**
 * One drawing serves as both the tray piece and the held piece. Position, scale, and shake are
 * derived from shared values on the UI thread, so dragging never re-renders React.
 * Position = tray center -> (finger, lifted above it) blended by `pickup`, pulled toward the
 * snapped cell by `magnet`; scale = tray size -> board size blended by `grow`.
 */
export const FloatingBlock = React.memo(function FloatingBlockImpl({ slot, pieceId, piece, values: v, shared, trayGeometry, cell, blockGap, simple }: Props) {
  const { shape } = piece;
  const w = shape.width * cell;
  const h = shape.height * cell;

  const active = useDerivedValue(() => isHeldPiece(slot, pieceId, shared.activeSlot.value, shared.hiddenKeys.value));
  const transform = useDerivedValue(() => {
    const { trayCenterX: tx, trayCenterY: ty, trayScale } = trayGeometry;
    if (!active.value) {
      return [{ translateX: tx }, { translateY: ty }, { scale: trayScale }, { translateX: -w / 2 }, { translateY: -h / 2 }];
    }
    const g = shared.geometry.value;
    const target = floatingCenter(v.fingerX.value, v.fingerY.value, shape.height, g.cell, g.lift);
    const snapX = g.boardX + g.boardPadding + v.snapCol.value * g.cell + w / 2;
    const snapY = g.boardY + g.boardPadding + v.snapRow.value * g.cell + h / 2;
    const px = target.x + (snapX - target.x) * v.magnet.value;
    const py = target.y + (snapY - target.y) * v.magnet.value;
    const cx = tx + (px - tx) * v.pickup.value + v.shakeX.value;
    const cy = ty + (py - ty) * v.pickup.value;
    const scale = trayScale + (1 - trayScale) * v.grow.value;
    return [{ translateX: cx }, { translateY: cy }, { scale }, { translateX: -w / 2 }, { translateY: -h / 2 }];
  });
  const elevation = useDerivedValue(() => active.value ? v.pickup.value * 0.9 : 0);

  const gap = blockGap;
  const size = cell - gap;
  const r = size * blockTokens.radiusRatio;
  const look = simple ? SIMPLE_LOOK : undefined;

  return (
    <Group transform={transform}>
      {!simple && (
        <Group opacity={elevation}>
          {shape.cells.map(([dr, dc]) => (
            <RoundedRect
              key={`s${dr},${dc}`}
              x={dc * cell + gap / 2 - size * 0.03}
              y={dr * cell + gap / 2 + size * 0.2}
              width={size * 1.06}
              height={size}
              r={r}
              color="rgba(0,0,0,0.32)"
            />
          ))}
        </Group>
      )}
      <ShapeRenderer shape={shape} colorIndex={piece.color} x={0} y={0} cell={cell} gap={gap} {...look} />
    </Group>
  );
});
