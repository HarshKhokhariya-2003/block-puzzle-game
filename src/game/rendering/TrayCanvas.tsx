import React, { useMemo } from 'react';
import { Canvas, Group } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import type { Tray } from '../types/game.types';
import type { GameLayout } from '../layout/boardLayout';
import { computeTrayLayout, fitShapeInSlot } from '../layout/trayLayout';
import { pieceKey } from '../gestures/pieceKey';
import { ShapeRenderer } from './ShapeRenderer';
import { SIMPLE_LOOK } from './renderingUtils';

interface Props {
  tray: Tray;
  layout: GameLayout;
  simple?: boolean;
  /** Per slot, the key of the piece drawn empty (being dragged or already placed). */
  hiddenKeys?: SharedValue<number[]>;
}

function SlotGroup({ slot, pieceId, hiddenKeys, children }: { slot: number; pieceId: number; hiddenKeys?: SharedValue<number[]>; children: React.ReactNode }) {
  const opacity = useDerivedValue(() => (hiddenKeys && hiddenKeys.value[slot] === pieceId ? 0 : 1));
  return <Group opacity={opacity}>{children}</Group>;
}

/** All three tray slots in one canvas. Used pieces (null) draw nothing. */
export const TrayCanvas = React.memo(function TrayCanvasImpl({ tray, layout, simple, hiddenKeys }: Props) {
  const slots = useMemo(() => computeTrayLayout(layout), [layout]);
  const look = simple ? SIMPLE_LOOK : undefined;
  return (
    <Canvas style={{ width: layout.slotWidth * slots.length, height: layout.trayHeight }}>
      {slots.map(slot => {
        const piece = tray[slot.slot];
        if (!piece) return null;
        const fit = fitShapeInSlot(piece.shape, slot, layout.trayCell);
        const gap = Math.max(1.5, fit.cell * 0.08);
        return (
          <SlotGroup key={slot.slot} slot={slot.slot} pieceId={pieceKey(piece)} hiddenKeys={hiddenKeys}>
            <ShapeRenderer
              shape={piece.shape}
              colorIndex={piece.color}
              x={fit.x}
              y={fit.y}
              cell={fit.cell}
              gap={gap}
              {...look}
            />
          </SlotGroup>
        );
      })}
    </Canvas>
  );
});
