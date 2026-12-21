/* eslint-disable no-bitwise */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Canvas, Group } from '@shopify/react-native-skia';
import type { Board, MoveResult, Tray } from '../../game/types/game.types';
import type { GameLayout } from '../../game/layout/boardLayout';
import { computeTrayLayout } from '../../game/layout/trayLayout';
import { BoardCanvas } from '../../game/rendering/BoardCanvas';
import { TrayCanvas } from '../../game/rendering/TrayCanvas';
import { FloatingBlock } from '../../game/rendering/FloatingBlock';
import { AnimatedGhost } from '../../game/rendering/GhostPreview';
import { LineHighlight } from '../../game/rendering/LineHighlight';
import { useBlockDrag } from '../../game/gestures/useBlockDrag';
import { useDragCoordinates } from '../../game/gestures/useDragCoordinates';
import { usePlacementTables } from '../../game/gestures/useDragPreview';
import { defaultDragConfig } from '../../game/gestures/dragConfig';
import type { SlotDragValues } from '../../game/gestures/drag.types';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { useSettingsStore } from '../../store/settingsStore';
import { lightImpact } from '../../services/haptics';
import { DraggableTrayPiece } from './DraggableTrayPiece';

interface Props {
  board: Board;
  tray: Tray;
  layout: GameLayout;
  /** Engine phase is 'ready': the game accepts moves. */
  enabled: boolean;
  place: (slot: number, row: number, col: number) => MoveResult;
  /** Offset of this component's top-left corner from the screen's, so the overlay can span the whole screen. */
  screenOffset: { x: number; y: number };
  lowEffects: boolean;
}

/**
 * Board + tray + drag overlay. The board and tray are measured (onLayout), the overlay is one
 * transparent full-screen Skia canvas that draws the line glow, ghost and floating piece from
 * shared values, and each tray slot has a pan gesture. Gameplay rules stay in the engine: this
 * layer only turns touches into `place(slot, row, col)` calls.
 */
export function GameInteractionLayer({ board, tray, layout, enabled, place, screenOffset, lowEffects }: Props) {
  const { width, height } = useWindowDimensions();
  const motionEnabled = useMotionEnabled();
  const { geometry, boardOrigin, onBoardLayout, onTrayLayout } = useDragCoordinates(layout, tray, defaultDragConfig);

  // The floating copy of each piece keeps its own shape until it has finished landing, so a new
  // tray can appear instantly underneath without changing the piece that is still bouncing.
  const [floatPieces, setFloatPieces] = useState<Tray>(tray);
  const trayRef = useRef(tray);
  trayRef.current = tray;
  // Slots whose floating copy is still finishing a landing keep showing the piece that landed.
  const landing = useRef<boolean[]>([false, false, false]);
  const syncFloats = useCallback(() => {
    const latest = trayRef.current;
    const idle = latest.map((_p, i) => !landing.current[i]);
    setFloatPieces(prev => {
      const next = latest.map((p, i) => (idle[i] ? p : (prev[i] ?? null)));
      return next.length === prev.length && next.every((p, i) => p === prev[i]) ? prev : next;
    });
  }, []);
  useEffect(syncFloats, [tray, syncFloats]);

  const haptic = useCallback((_kind: 'land' | 'invalid') => {
    if (useSettingsStore.getState().haptics) lightImpact();
  }, []);

  const drag = useBlockDrag({
    geometry,
    enabled,
    motionEnabled,
    place,
    haptic,
    onSlotIdle: syncFloats,
    landing,
  });
  usePlacementTables(board, tray, drag.shared);

  // A slot may only be picked up once its floating copy is the tray's current piece.
  const floatReady = drag.shared.floatReady;
  useEffect(() => {
    let mask = 0;
    tray.forEach((p, i) => {
      if (floatPieces[i] === p) mask |= 1 << i;
    });
    floatReady.value = mask;
  }, [tray, floatPieces, floatReady]);

  const slotRects = useMemo(() => computeTrayLayout(layout), [layout]);

  return (
    <View style={styles.fill}>
      <View
        onLayout={onBoardLayout}
        style={[styles.board, { width: layout.boardSize, height: layout.boardSize, marginBottom: layout.gap }]}
      >
        <BoardCanvas board={board} layout={layout} simple={lowEffects} />
      </View>
      <View onLayout={onTrayLayout} style={[styles.tray, { width: layout.slotWidth * slotRects.length, height: layout.trayHeight }]}>
        <TrayCanvas tray={tray} layout={layout} simple={lowEffects} hiddenKeys={drag.shared.hiddenKeys} />
        {slotRects.map(rect => (
          <DraggableTrayPiece
            key={rect.slot}
            rect={rect}
            gesture={drag.gestures[rect.slot] as (typeof drag.gestures)[number]}
            present={tray[rect.slot] != null}
          />
        ))}
      </View>
      <Canvas
        pointerEvents="none"
        style={[styles.overlay, { left: -screenOffset.x, top: -screenOffset.y, width, height }]}
      >
        <Group transform={[{ translateX: screenOffset.x }, { translateY: screenOffset.y }]}>
          <LineHighlight shared={drag.shared} layout={layout} boardX={boardOrigin.x} boardY={boardOrigin.y} />
          {floatPieces.map((piece, i) =>
            piece ? (
              <AnimatedGhost
                key={`g${i}`}
                slot={i}
                piece={piece}
                values={drag.slots[i] as SlotDragValues}
                shared={drag.shared}
                cell={layout.cell}
                blockGap={layout.blockGap}
              />
            ) : null,
          )}
          {floatPieces.map((piece, i) =>
            piece ? (
              <FloatingBlock
                key={`f${i}`}
                slot={i}
                piece={piece}
                values={drag.slots[i] as SlotDragValues}
                shared={drag.shared}
                cell={layout.cell}
                blockGap={layout.blockGap}
                simple={lowEffects}
              />
            ) : null,
          )}
        </Group>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'center' },
  board: { alignSelf: 'center' },
  tray: { alignSelf: 'center' },
  overlay: { position: 'absolute' },
});
