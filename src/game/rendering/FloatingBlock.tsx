/* eslint-disable no-bitwise */
import React from 'react';
import { Group, RoundedRect } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import type { Piece } from '../types/game.types';
import type { DragShared, SlotDragValues } from '../gestures/drag.types';
import { floatingCenter } from '../gestures/dragMath';
import { ShapeRenderer } from './ShapeRenderer';
import { SIMPLE_LOOK } from './renderingUtils';
import { blockTokens } from '../../theme/gameTokens';

interface Props {
  slot: number;
  piece: Piece;
  values: SlotDragValues;
  shared: DragShared;
  /** Board cell pitch and block gap: the piece is drawn at board size and scaled down while in the tray. */
  cell: number;
  blockGap: number;
  /** Low-effects mode: no gloss and no elevation shadow. */
  simple?: boolean;
}

/**
 * The piece being dragged. Drawn once at board size; position, scale, shake and bounce are
 * derived from shared values on the UI thread, so dragging never re-renders React.
 * Position = tray center -> (finger, lifted above it) blended by `pickup`, pulled toward the
 * snapped cell by `magnet`; scale = tray size -> board size blended by `grow`.
 */
export const FloatingBlock = React.memo(function FloatingBlockImpl({ slot, piece, values: v, shared, cell, blockGap, simple }: Props) {
  const { shape } = piece;
  const w = shape.width * cell;
  const h = shape.height * cell;

  // Invisible until this copy shows the piece that is in the tray now (never the previous one).
  const opacity = useDerivedValue(() => v.floatOpacity.value * ((shared.floatReady.value >> slot) & 1));
  const transform = useDerivedValue(() => {
    const g = shared.geometry.value;
    const s = g.slots[slot];
    const tx = s ? s.trayCenterX : 0;
    const ty = s ? s.trayCenterY : 0;
    const trayScale = s ? s.trayScale : 1;
    const target = floatingCenter(v.fingerX.value, v.fingerY.value, shape.height, g.cell, g.lift);
    const snapX = g.boardX + g.boardPadding + v.snapCol.value * g.cell + w / 2;
    const snapY = g.boardY + g.boardPadding + v.snapRow.value * g.cell + h / 2;
    const px = target.x + (snapX - target.x) * v.magnet.value;
    const py = target.y + (snapY - target.y) * v.magnet.value;
    const cx = tx + (px - tx) * v.pickup.value + v.shakeX.value;
    const cy = ty + (py - ty) * v.pickup.value;
    const scale = (trayScale + (1 - trayScale) * v.grow.value) * v.landScale.value;
    return [{ translateX: cx }, { translateY: cy }, { scale }, { translateX: -w / 2 }, { translateY: -h / 2 }];
  });
  const elevation = useDerivedValue(() => v.pickup.value * 0.9);

  const gap = blockGap;
  const size = cell - gap;
  const r = size * blockTokens.radiusRatio;
  const look = simple ? SIMPLE_LOOK : undefined;

  return (
    <Group opacity={opacity} transform={transform}>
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
