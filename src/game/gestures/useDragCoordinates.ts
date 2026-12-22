import { pieceKey } from './pieceKey';
import { useCallback, useMemo, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import type { GameLayout } from '../layout/boardLayout';
import { computeTrayLayout, fitShapeInSlot } from '../layout/trayLayout';
import type { Tray } from '../types/game.types';
import { computeLift } from './dragMath';
import type { DragConfig } from './dragConfig';
import type { DragGeometry, SlotGeometry } from './drag.types';

interface Origin {
  x: number;
  y: number;
}

/**
 * Pure: builds the geometry the UI thread needs (board origin, per-slot tray centers and sizes)
 * from the responsive layout, the measured board/tray origins and the current tray.
 * All coordinates are in the overlay's space (the play area), so nothing is hardcoded to a screen.
 */
export function computeDragGeometry(
  layout: GameLayout,
  boardOrigin: Origin,
  trayOrigin: Origin,
  tray: Tray,
  cfg: Pick<DragConfig, 'liftCells' | 'minLiftPx'>,
): DragGeometry {
  const slotRects = computeTrayLayout(layout);
  const slots: SlotGeometry[] = slotRects.map(rect => {
    const piece = tray[rect.slot] ?? null;
    const originX = trayOrigin.x + rect.x;
    const originY = trayOrigin.y + rect.y;
    if (!piece) {
      return {
        present: false,
        pieceKey: -1,
        cols: 1,
        rows: 1,
        trayCenterX: originX + rect.width / 2,
        trayCenterY: originY + rect.height / 2,
        trayScale: 1,
        originX,
        originY,
      };
    }
    const fit = fitShapeInSlot(piece.shape, rect, layout.trayCell);
    return {
      present: true,
      pieceKey: pieceKey(piece),
      cols: piece.shape.width,
      rows: piece.shape.height,
      trayCenterX: trayOrigin.x + fit.x + fit.width / 2,
      trayCenterY: trayOrigin.y + fit.y + fit.height / 2,
      trayScale: layout.cell > 0 ? fit.cell / layout.cell : 1,
      originX,
      originY,
    };
  });
  return {
    boardX: boardOrigin.x,
    boardY: boardOrigin.y,
    boardPadding: layout.boardPadding,
    boardSize: layout.gridCells,
    cell: layout.cell,
    lift: computeLift(layout.cell, cfg),
    slots,
  };
}

/**
 * Measures where the board and tray sit inside the play area (via onLayout, never hardcoded) and
 * returns the geometry plus the two layout handlers. Updates only when layout changes.
 */
export function useDragCoordinates(layout: GameLayout, tray: Tray, cfg: DragConfig) {
  const [boardOrigin, setBoardOrigin] = useState<Origin>({ x: 0, y: 0 });
  const [trayOrigin, setTrayOrigin] = useState<Origin>({ x: 0, y: 0 });

  const onBoardLayout = useCallback((e: LayoutChangeEvent) => {
    const { x, y } = e.nativeEvent.layout;
    setBoardOrigin(prev => (prev.x === x && prev.y === y ? prev : { x, y }));
  }, []);
  const onTrayLayout = useCallback((e: LayoutChangeEvent) => {
    const { x, y } = e.nativeEvent.layout;
    setTrayOrigin(prev => (prev.x === x && prev.y === y ? prev : { x, y }));
  }, []);

  const geometry = useMemo(
    () => computeDragGeometry(layout, boardOrigin, trayOrigin, tray, cfg),
    [layout, boardOrigin, trayOrigin, tray, cfg],
  );
  return { geometry, boardOrigin, trayOrigin, onBoardLayout, onTrayLayout };
}
