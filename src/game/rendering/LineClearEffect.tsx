import React, { useEffect, useMemo } from 'react';
import { Group, LinearGradient, Rect, Skia, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import type { MoveSuccess } from '../types/game.types';
import type { GameLayout } from '../layout/boardLayout';
import { cellOrigin } from '../layout/coordinateUtils';
import { sweepDistance, visualTiming } from '../animations/animationManager';
import { useVisualProgress } from '../../hooks/useVisualProgress';
import { ParticleSystem } from '../effects/ParticleSystem';
import { particleLimits } from '../effects/particles';
import { ClearingTiles } from './ClearingTiles';

export type ClearVisual = Pick<MoveSuccess, 'clearedCells' | 'clearedRows' | 'clearedCols' | 'linesCleared' | 'points' | 'combo'>;

function LightSweep({ index, vertical, layout, progress }: {
  index: number;
  vertical?: boolean;
  layout: GameLayout;
  progress: SharedValue<number>;
}) {
  const { x, y } = cellOrigin(layout, vertical ? 0 : index, vertical ? index : 0);
  const { boardSize, cell, blockSize } = layout;
  const band = cell * 1.8;
  const transform = useDerivedValue(() => {
    const offset = -band + Math.min(1, progress.value / 0.56) * (boardSize + band);
    return [{ translateX: x + (vertical ? 0 : offset) }, { translateY: y + (vertical ? offset : 0) }];
  });
  const opacity = useDerivedValue(() => Math.min(0.83, progress.value * 24, Math.max(0, (0.61 - progress.value) * 15)));
  return (
    <Group transform={transform} opacity={opacity}>
      <Rect x={0} y={0} width={vertical ? blockSize : band} height={vertical ? band : blockSize}>
        <LinearGradient start={vec(0, 0)} end={vec(vertical ? 0 : band, vertical ? band : 0)}
          colors={['#FFFFFF00', '#FFE2A04D', '#FFFBE8', '#FFF8E900']} positions={[0, 0.52, 0.77, 1]} />
      </Rect>
    </Group>
  );
}

/** Engine cells remain authoritative. This layer paints only their recorded pre-clear colors. */
export function LineClearEffect({ clear, layout, motion, simple, onComplete }: {
  clear: ClearVisual;
  layout: GameLayout;
  motion: boolean;
  simple: boolean;
  onComplete: () => void;
}) {
  const duration = motion ? (simple ? visualTiming.lowClear : visualTiming.clear) : visualTiming.staticClear;
  const { progress, finished } = useVisualProgress(duration, motion);
  useEffect(() => {
    if (finished) onComplete();
  }, [finished, onComplete]);
  const tiles = useMemo(() => clear.clearedCells.map(cell => {
    const { x, y } = cellOrigin(layout, cell.row, cell.col);
    return {
      x,
      y,
      color: cell.color,
      delay: sweepDistance(cell, clear.clearedRows, clear.clearedCols, layout.gridCells) * 0.32,
    };
  }), [clear, layout]);
  const origins = useMemo(() => tiles.map(tile => ({
    x: tile.x + layout.blockSize / 2,
    y: tile.y + layout.blockSize / 2,
    color: tile.color,
    delay: 0.12 + tile.delay * 0.875,
  })), [layout.blockSize, tiles]);
  const clip = useMemo(() => {
    const builder = Skia.PathBuilder.Make();
    for (const cell of clear.clearedCells) {
      const { x, y } = cellOrigin(layout, cell.row, cell.col);
      const size = layout.blockSize;
      builder.addRRect(Skia.RRectXY(Skia.XYWHRect(x, y, size, size), size * 0.22, size * 0.22));
    }
    return builder.build();
  }, [clear.clearedCells, layout]);
  if (finished || !origins.length) return null;
  if (!motion) {
    return <Group clip={clip}><Rect x={0} y={0} width={layout.boardSize} height={layout.boardSize} color="#FFE9AA38" /></Group>;
  }
  return (
    <Group>
      <ClearingTiles tiles={tiles} size={layout.blockSize} simple={simple} progress={progress} />
      <Group clip={clip}>
        {clear.clearedRows.map(row => <LightSweep key={'r' + row} index={row} layout={layout} progress={progress} />)}
        {clear.clearedCols.map(col => <LightSweep key={'c' + col} index={col} vertical layout={layout} progress={progress} />)}
      </Group>
      <ParticleSystem origins={origins} cell={layout.cell} progress={progress}
        count={8 + clear.linesCleared * 6 + Math.min(clear.combo.after, 8) * 3}
        limit={simple ? particleLimits.low : particleLimits.normal} spread={1 + Math.min(clear.combo.after, 8) * 0.065} />
    </Group>
  );
}
