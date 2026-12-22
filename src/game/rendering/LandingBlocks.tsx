import React, { useEffect, useMemo } from 'react';
import { Group, Path, RoundedRect, Skia } from '@shopify/react-native-skia';
import { interpolate, useDerivedValue, type SharedValue } from 'react-native-reanimated';
import type { GameLayout } from '../layout/boardLayout';
import type { ClearedCell } from '../types/game.types';
import { cellOrigin } from '../layout/coordinateUtils';
import { BOARD_SIZE } from '../engine/config';
import { defaultAnimationConfig } from '../animations/animationConfig';
import { useVisualProgress } from '../../hooks/useVisualProgress';
import { ParticleSystem } from '../effects/ParticleSystem';
import { particleLimits } from '../effects/particles';
import { Block } from './BlockRenderer';
import { SIMPLE_LOOK } from './renderingUtils';
import { getBlockPalette } from './palette';

export function LandingBlocks({ cells, layout, simple, onComplete }: {
  cells: readonly ClearedCell[];
  layout: GameLayout;
  simple: boolean;
  onComplete: () => void;
}) {
  const { progress, finished } = useVisualProgress(defaultAnimationConfig.landBounceMs, true);
  const glow = useDerivedValue(() => Math.pow(1 - progress.value, 2) * (simple ? 0.19 : 0.38));
  useEffect(() => {
    if (finished) onComplete();
  }, [finished, onComplete]);
  const origins = useMemo(() => cells.map(cell => {
    const { x, y } = cellOrigin(layout, cell.row, cell.col);
    return { x: x + layout.blockSize / 2, y: y + layout.blockSize / 2, color: cell.color };
  }), [cells, layout]);
  const rim = useMemo(() => {
    const builder = Skia.PathBuilder.Make();
    const occupied = new Set(cells.map(cell => cell.row * BOARD_SIZE + cell.col));
    const seen = new Set(occupied);
    for (const cell of cells) {
      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
        const row = cell.row + dr;
        const col = cell.col + dc;
        const key = row * BOARD_SIZE + col;
        if (row < 0 || col < 0 || row >= BOARD_SIZE || col >= BOARD_SIZE || seen.has(key)) continue;
        seen.add(key);
        const { x, y } = cellOrigin(layout, row, col);
        const size = layout.blockSize;
        builder.addRRect(Skia.RRectXY(Skia.XYWHRect(x + 1, y + 1, size - 2, size - 2), size * 0.22, size * 0.22));
      }
    }
    return builder.build();
  }, [cells, layout]);
  return (
    <Group>
      {!simple && <Path path={rim} style="stroke" strokeWidth={0.8} color="#B3DAFF72" opacity={glow} />}
      {cells.map(cell => (
        <LandingCell key={cell.row + ':' + cell.col} cell={cell} layout={layout} simple={simple}
          progress={progress} glow={glow} />
      ))}
      {!finished && origins.length > 0 && <ParticleSystem origins={origins} cell={layout.cell}
        progress={progress} count={simple ? 4 : 10} limit={simple ? particleLimits.low : particleLimits.normal} spread={0.58} />}
    </Group>
  );
}

function LandingCell({ cell, layout, simple, progress, glow }: {
  cell: ClearedCell;
  layout: GameLayout;
  simple: boolean;
  progress: SharedValue<number>;
  glow: SharedValue<number>;
}) {
  const { x, y } = cellOrigin(layout, cell.row, cell.col);
  const size = layout.blockSize;
  const centerX = x + size / 2;
  const centerY = y + size / 2;
  const peak = defaultAnimationConfig.landBounceScale;
  const transform = useDerivedValue(() => [
    { translateX: centerX }, { translateY: centerY },
    { scaleX: interpolate(progress.value, [0, 0.24, 0.55, 1], [0.95, peak, 0.985, 1]) },
    { scaleY: interpolate(progress.value, [0, 0.24, 0.55, 1], [0.95, 0.925, 1.045, 1]) },
    { translateX: -centerX }, { translateY: -centerY },
  ]);
  const palette = getBlockPalette(cell.color);
  return (
    <Group transform={transform}>
      {!simple && <RoundedRect x={x - 1} y={y + 2} width={size + 2} height={size + 1}
        r={size * 0.25} color="#081020" opacity={glow} />}
      <Block x={x} y={y} size={size} colorIndex={cell.color} {...(simple ? SIMPLE_LOOK : undefined)} />
      <RoundedRect x={x} y={y} width={size} height={size} r={size * 0.22}
        color={palette.light} opacity={glow} style="stroke" strokeWidth={2} />
    </Group>
  );
}
