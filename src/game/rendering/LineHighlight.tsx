/* eslint-disable no-bitwise -- line masks are packed into one number so they can live in a shared value */
import React from 'react';
import { Group, RoundedRect } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import { BOARD_SIZE } from '../engine/config';
import type { GameLayout } from '../layout/boardLayout';
import type { DragShared } from '../gestures/drag.types';

interface Props {
  shared: DragShared;
  layout: Pick<GameLayout, 'boardPadding' | 'cell' | 'blockGap'>;
  /** Board origin in the overlay's coordinate space. */
  boardX: number;
  boardY: number;
}

interface BarProps {
  bit: number;
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  shared: DragShared;
}

const LineBar = React.memo(function LineBarImpl({ bit, x, y, width, height, radius, shared }: BarProps) {
  const opacity = useDerivedValue(() => (((shared.lineMask.value >> bit) & 1) === 1 ? shared.lineAlpha.value : 0));
  return (
    <Group opacity={opacity}>
      <RoundedRect x={x} y={y} width={width} height={height} r={radius} color="rgba(255, 207, 90, 0.26)" />
      <RoundedRect x={x} y={y} width={width} height={height} r={radius} style="stroke" strokeWidth={2} color="rgba(255, 224, 140, 0.75)" />
    </Group>
  );
});

/**
 * Glow over rows and columns that the piece being dragged would complete. Which lines glow is a
 * bitmask in a shared value, set only when the snapped cell changes; nothing here touches the
 * board or the score.
 */
export const LineHighlight = React.memo(function LineHighlightImpl({ shared, layout, boardX, boardY }: Props) {
  const { boardPadding, cell, blockGap } = layout;
  const span = cell * BOARD_SIZE;
  const inset = blockGap / 2;
  const radius = Math.max(4, cell * 0.2);
  const bars: React.ReactElement[] = [];
  for (let i = 0; i < BOARD_SIZE; i++) {
    bars.push(
      <LineBar
        key={`r${i}`}
        bit={i}
        x={boardX + boardPadding + inset}
        y={boardY + boardPadding + i * cell + inset}
        width={span - blockGap}
        height={cell - blockGap}
        radius={radius}
        shared={shared}
      />,
      <LineBar
        key={`c${i}`}
        bit={BOARD_SIZE + i}
        x={boardX + boardPadding + i * cell + inset}
        y={boardY + boardPadding + inset}
        width={cell - blockGap}
        height={span - blockGap}
        radius={radius}
        shared={shared}
      />,
    );
  }
  return <Group>{bars}</Group>;
});
