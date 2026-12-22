import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Canvas, Group, LinearGradient, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import type { Board, MoveResult, MoveSuccess, Tray } from '../../game/types/game.types';
import type { GameLayout } from '../../game/layout/boardLayout';
import { computeTrayLayout } from '../../game/layout/trayLayout';
import { cellOrigin } from '../../game/layout/coordinateUtils';
import { BoardDrawing } from '../../game/rendering/BoardCanvas';
import { FloatingBlock } from '../../game/rendering/FloatingBlock';
import { AnimatedGhost } from '../../game/rendering/GhostPreview';
import { LineHighlight } from '../../game/rendering/LineHighlight';
import { useBlockDrag } from '../../game/gestures/useBlockDrag';
import { useDragCoordinates } from '../../game/gestures/useDragCoordinates';
import { buildPlacementTables, tableIndex } from '../../game/gestures/dragMath';
import { defaultDragConfig } from '../../game/gestures/dragConfig';
import { pieceKey } from '../../game/gestures/pieceKey';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { playDropFeedback } from '../../hooks/useGameFeedback';
import { LineClearReward } from './LineClearReward';
import { HighScoreReward } from './HighScoreReward';
import { DraggableTrayPiece } from './DraggableTrayPiece';
import { describeMove } from '../../game/animations/animationManager';
import { cabinet } from '../../theme/colors';

interface Props {
  board: Board;
  tray: Tray;
  layout: GameLayout;
  enabled: boolean;
  place: (slot: number, row: number, col: number) => MoveResult;
  screenOffset: { x: number; y: number };
  lowEffects: boolean;
  lastMove: MoveSuccess | null;
  lastClear: MoveSuccess | null;
  recordMove: number | null;
  practiceTarget?: { slot: number; row: number; col: number };
}

/** Publishes gesture targets after Skia commits the board and tray together. */
function ScenePresentation({ move, onPresented }: {
  move: MoveSuccess | null;
  onPresented: (slot: number, pieceId: number, gameOver: boolean) => void;
}) {
  useEffect(() => {
    // The Skia reconciler queues its redraw after the commit. Keep the previous frame intact
    // until then, rather than hiding the float as soon as the engine accepts the move.
    const frame = requestAnimationFrame(() => onPresented(move?.slot ?? -1, pieceKey(move?.piece), move?.gameOver ?? false));
    return () => cancelAnimationFrame(frame);
  }, [move, onPresented]);
  return null;
}

/** Board, tray, and floating piece share one Skia scene so a move is presented in one frame. */
export function GameInteractionLayer({ board, tray, layout, enabled, place, screenOffset, lowEffects, lastMove, lastClear, recordMove, practiceTarget }: Props) {
  const { width, height } = useWindowDimensions();
  const motion = useMotionEnabled();
  const { geometry, boardOrigin, trayOrigin, onBoardLayout, onTrayLayout } = useDragCoordinates(layout, tray, defaultDragConfig);
  const tables = useMemo(() => {
    const next = buildPlacementTables(board, tray);
    if (!practiceTarget) return next;
    const targetIndex = tableIndex(practiceTarget.row, practiceTarget.col, board.length);
    return next.map((table, slot) => table.map((mask, index) => (
      slot === practiceTarget.slot && index === targetIndex ? mask : -1
    )));
  }, [board, practiceTarget, tray]);
  const drag = useBlockDrag({ geometry, tables, enabled, motionEnabled: motion, place, onDrop: practiceTarget ? undefined : playDropFeedback });

  const animation = useMemo(() => lastMove && describeMove(lastMove, recordMove), [lastMove, recordMove]);
  const showRecord = animation?.events.includes('HIGH_SCORE_REACHED');
  const clear = useMemo(() => lastClear ? {
    key: lastClear.state.moveCount, result: lastClear, motion,
  } : null, [lastClear, motion]);
  const boardClip = useMemo(
    () => Skia.XYWHRect(boardOrigin.x, boardOrigin.y, layout.boardSize, layout.boardSize),
    [boardOrigin, layout.boardSize],
  );
  const slotRects = useMemo(() => computeTrayLayout(layout), [layout]);
  const shelfWidth = layout.slotWidth * slotRects.length - 4;
  const shelfY = layout.trayHeight * 0.05;
  const shelfHeight = layout.trayHeight * 0.83;
  const joinY = boardOrigin.y + layout.boardSize - 22;
  const joinHeight = trayOrigin.y + shelfY + 22 - joinY;
  const target = practiceTarget && enabled ? cellOrigin(layout, practiceTarget.row, practiceTarget.col) : null;

  return (
    <View style={[styles.fill, { paddingTop: layout.gap }]}>
      <View collapsable={false} onLayout={onBoardLayout} style={[styles.anchor, {
        width: layout.boardSize, height: layout.boardSize, marginBottom: Math.round(layout.gap * 0.35),
      }]} />
      <View collapsable={false} onLayout={onTrayLayout} style={[styles.anchor, {
        width: layout.slotWidth * slotRects.length, height: layout.trayHeight,
      }]}>
        {slotRects.map(rect => (
          <DraggableTrayPiece key={rect.slot} rect={rect} gesture={drag.gestures[rect.slot]!}
            present={tray[rect.slot] != null} />
        ))}
      </View>
      <Canvas pointerEvents="none" style={[styles.canvas, { left: -screenOffset.x, top: -screenOffset.y, width, height }]}>
        <Group transform={[{ translateX: screenOffset.x }, { translateY: screenOffset.y }]}>
          {joinHeight > 0 && layout.boardSize > 24 && (
            <RoundedRect x={boardOrigin.x + 10} y={joinY} width={layout.boardSize - 20} height={joinHeight} r={12}>
              <LinearGradient start={vec(0, joinY)} end={vec(0, joinY + joinHeight)}
                colors={[cabinet.bottomLip, '#263653', '#172238']} positions={[0, 0.52, 1]} />
            </RoundedRect>
          )}
          <Group transform={[{ translateX: boardOrigin.x }, { translateY: boardOrigin.y }]}>
            <BoardDrawing board={board} layout={layout} simple={lowEffects} clear={clear}
              landing={animation?.events.includes('BLOCK_PLACED') ? animation.move : null}
              record={animation?.events.includes('HIGH_SCORE_REACHED') ? animation.move : null} motion={motion} />
            {target && (
              <>
                <RoundedRect x={target.x} y={target.y} width={layout.blockSize} height={layout.blockSize}
                  r={layout.blockSize * 0.21} color="#FFD47C33" />
                <RoundedRect x={target.x + 1} y={target.y + 1} width={layout.blockSize - 2} height={layout.blockSize - 2}
                  r={layout.blockSize * 0.21} color={cabinet.scoreGold} style="stroke" strokeWidth={2} />
              </>
            )}
          </Group>
          <Group transform={[{ translateX: trayOrigin.x }, { translateY: trayOrigin.y }]}>
            <RoundedRect x={2} y={shelfY + 5} width={shelfWidth} height={shelfHeight} r={17} color={cabinet.bottomLip} />
            <RoundedRect x={2} y={shelfY} width={shelfWidth} height={shelfHeight} r={17}>
              <LinearGradient start={vec(0, shelfY)} end={vec(0, shelfY + shelfHeight)}
                colors={['#11192D', '#202B47', '#283552']} positions={[0, 0.6, 1]} />
            </RoundedRect>
            <RoundedRect x={2.5} y={shelfY + 0.5} width={shelfWidth - 1} height={shelfHeight - 1} r={17}
              color={cabinet.subtleEdge} style="stroke" strokeWidth={1} />
            {slotRects.slice(1).map(rect => (
              <RoundedRect key={rect.slot} x={rect.x - 0.5} y={shelfY + shelfHeight * 0.2}
                width={1} height={shelfHeight * 0.6} r={0.5} color="#7287B029" />
            ))}
          </Group>
          <Group clip={boardClip}>
            <LineHighlight shared={drag.shared} layout={layout} boardX={boardOrigin.x} boardY={boardOrigin.y} />
            {tray.map((piece, slot) => piece && (
              <AnimatedGhost key={`ghost:${slot}:${pieceKey(piece)}`} slot={slot} pieceId={pieceKey(piece)} piece={piece}
                values={drag.slots[slot]!} shared={drag.shared} cell={layout.cell} blockGap={layout.blockGap} />
            ))}
          </Group>
          {tray.map((piece, slot) => piece && (
            <FloatingBlock key={`floating:${slot}:${pieceKey(piece)}`} slot={slot} pieceId={pieceKey(piece)} piece={piece}
              values={drag.slots[slot]!} shared={drag.shared} cell={layout.cell} blockGap={layout.blockGap}
              trayGeometry={geometry.slots[slot]!} simple={lowEffects} />
          ))}
        </Group>
        <ScenePresentation move={lastMove} onPresented={drag.onScenePresented} />
      </Canvas>
      {!practiceTarget && !showRecord && animation?.events.includes('COMBO_TRIGGERED') && (
        <LineClearReward key={animation.move.state.moveCount} lines={animation.move.linesCleared}
          points={animation.move.points.total} combo={animation.move.combo.after}
          centerY={boardOrigin.y + layout.boardSize / 2} boardSize={layout.boardSize} motion={motion} lowEffects={lowEffects} />
      )}
      {animation && showRecord && (
        <HighScoreReward key={`high-score:${animation.move.state.moveCount}`} boardSize={layout.boardSize}
          centerY={boardOrigin.y + layout.boardSize / 2} motion={motion} lowEffects={lowEffects} move={animation.move} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  anchor: { alignSelf: 'center' },
  canvas: { position: 'absolute' },
});
