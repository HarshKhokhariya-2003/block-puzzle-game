import React, { useMemo } from 'react';
import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import type { Board } from '../types/game.types';
import { computeBoardGeometry, type GameLayout } from '../layout/boardLayout';
import { cellOrigin } from '../layout/coordinateUtils';
import { Block } from './BlockRenderer';
import { BoardBackground } from './BoardBackground';
import { GhostPreview, type PreviewState } from './GhostPreview';
import { SIMPLE_LOOK, occupiedCells } from './renderingUtils';

interface Props {
  board: Board;
  layout: GameLayout;
  preview?: PreviewState | null;
  /** Low-effects mode: no gloss and no shadows. */
  simple?: boolean;
}

/**
 * The whole 8x8 board in one Skia canvas: background, all 64 empty slots (a single Path, one
 * draw call, built once per layout), then the occupied blocks read from the real board,
 * then the optional ghost preview. Memoized so it only redraws when its inputs change.
 */
export const BoardCanvas = React.memo(function BoardCanvasImpl({ board, layout, preview, simple }: Props) {
  const { boardSize, boardRadius, blockSize } = layout;

  const slots = useMemo(() => {
    const builder = Skia.PathBuilder.Make();
    const r = blockSize * 0.22;
    for (const c of computeBoardGeometry(layout)) {
      builder.addRRect(Skia.RRectXY(Skia.XYWHRect(c.x, c.y, c.size, c.size), r, r));
    }
    return builder.build();
  }, [layout, blockSize]);

  const occupied = useMemo(() => occupiedCells(board), [board]);
  const look = simple ? SIMPLE_LOOK : undefined;

  return (
    <Canvas style={{ width: boardSize, height: boardSize }}>
      <BoardBackground size={boardSize} radius={boardRadius} />
      <Path path={slots} color="rgba(6, 11, 40, 0.5)" />
      <Path path={slots} style="stroke" strokeWidth={1} color="rgba(255,255,255,0.05)" />
      {occupied.map(c => {
        const { x, y } = cellOrigin(layout, c.row, c.col);
        return <Block key={c.row * 8 + c.col} x={x} y={y} size={blockSize} colorIndex={c.color} {...look} />;
      })}
      {preview && <GhostPreview preview={preview} layout={layout} />}
    </Canvas>
  );
});
