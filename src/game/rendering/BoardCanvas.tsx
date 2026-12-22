import React, { useCallback, useMemo, useState } from 'react';
import { Canvas, Group, PaintStyle, Picture, Skia } from '@shopify/react-native-skia';
import type { Board, MoveSuccess } from '../types/game.types';
import { BOARD_SIZE } from '../engine/config';
import { computeBoardGeometry, type GameLayout } from '../layout/boardLayout';
import { cellOrigin } from '../layout/coordinateUtils';
import { getBlockPicture } from './BlockRenderer';
import { BoardBackground } from './BoardBackground';
import { GhostPreview, type PreviewState } from './GhostPreview';
import { LineClearEffect, type ClearVisual } from './LineClearEffect';
import { LandingBlocks } from './LandingBlocks';
import { SIMPLE_LOOK, occupiedCells } from './renderingUtils';
import { exposedClearCells } from '../animations/animationManager';
import { RecordBurst } from '../effects/RecordBurst';

interface Props {
  board: Board;
  layout: GameLayout;
  preview?: PreviewState | null;
  clear?: { key: number; result: ClearVisual; motion: boolean } | null;
  /** Low-effects mode: no gloss and no shadows. */
  simple?: boolean;
  landing?: MoveSuccess | null;
  motion?: boolean;
  record?: MoveSuccess | null;
}

export function BoardCanvas(props: Props) {
  return <Canvas style={{ width: props.layout.boardSize, height: props.layout.boardSize }}><BoardDrawing {...props} /></Canvas>;
}

/**
 * The whole 8x8 board in one Skia canvas: background, all 64 empty slots (a single Path, one
 * draw call, built once per layout), then the occupied blocks read from the real board,
 * then the optional ghost preview. Memoized so it only redraws when its inputs change.
 */
export const BoardDrawing = React.memo(function BoardDrawingImpl({ board, layout, preview, clear, simple, landing, motion = false, record }: Props) {
  const { boardSize, boardRadius, blockSize } = layout;
  const bounds = useMemo(() => Skia.XYWHRect(0, 0, boardSize, boardSize), [boardSize]);

  const base = useMemo(() => {
    const builder = Skia.PathBuilder.Make();
    const r = blockSize * 0.22;
    for (const c of computeBoardGeometry(layout)) {
      builder.addRRect(Skia.RRectXY(Skia.XYWHRect(c.x, c.y, c.size, c.size), r, r));
    }
    const path = builder.build();
    const recorder = Skia.PictureRecorder();
    const canvas = recorder.beginRecording();
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color('#11192E'));
    canvas.drawPath(path, paint);
    paint.setColor(Skia.Color('#60739A4D'));
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(1);
    canvas.drawPath(path, paint);
    return recorder.finishRecordingAsPicture();
  }, [layout, blockSize]);

  const [settledMove, setSettledMove] = useState<MoveSuccess | null>(null);
  const [finishedClear, setFinishedClear] = useState<ClearVisual | null>(null);
  const finishLanding = useCallback(() => setSettledMove(landing ?? null), [landing]);
  const clearResult = clear?.result;
  const finishClear = useCallback(() => setFinishedClear(clearResult ?? null), [clearResult]);
  const landed = useMemo(() => motion && landing && landing !== settledMove
    ? new Set(landing.placedCells.map(cell => cell.row * BOARD_SIZE + cell.col)) : null, [landing, motion, settledMove]);
  const occupied = useMemo(() => occupiedCells(board), [board]);
  const visibleClear = useMemo(() => clearResult && clearResult !== finishedClear ? {
    ...clearResult, clearedCells: exposedClearCells(clearResult, board),
  } : null, [board, clearResult, finishedClear]);
  const settled = useMemo(() => {
    const recorder = Skia.PictureRecorder();
    const canvas = recorder.beginRecording();
    const look = simple ? SIMPLE_LOOK : {};
    for (const cell of occupied) {
      if (landed?.has(cell.row * BOARD_SIZE + cell.col)) continue;
      const { x, y } = cellOrigin(layout, cell.row, cell.col);
      canvas.save();
      canvas.translate(x, y);
      canvas.drawPicture(getBlockPicture(blockSize, cell.color, look));
      canvas.restore();
    }
    return recorder.finishRecordingAsPicture();
  }, [blockSize, landed, layout, occupied, simple]);

  return (
    <Group clip={bounds}>
      <BoardBackground size={boardSize} radius={boardRadius} />
      <Picture picture={base} />
      <Picture picture={settled} />
      {landed && landing && (
        <LandingBlocks key={`landing:${landing.state.moveCount}`} cells={occupied.filter(c => landed.has(c.row * BOARD_SIZE + c.col))}
          layout={layout} simple={!!simple} onComplete={finishLanding} />
      )}
      {clear && visibleClear && (
        <LineClearEffect key={`clear:${clear.key}`} clear={visibleClear} layout={layout}
          motion={clear.motion} simple={!!simple} onComplete={finishClear} />
      )}
      {motion && record && <RecordBurst key={`record:${record.state.moveCount}`} layout={layout} simple={!!simple} />}
      {preview && <GhostPreview preview={preview} layout={layout} />}
    </Group>
  );
});
