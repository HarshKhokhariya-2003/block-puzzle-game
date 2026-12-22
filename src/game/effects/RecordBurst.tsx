import React, { useMemo } from 'react';
import { Group, RoundedRect } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import { visualTiming } from '../animations/animationManager';
import type { GameLayout } from '../layout/boardLayout';
import { useVisualProgress } from '../../hooks/useVisualProgress';
import { ParticleSystem } from './ParticleSystem';

export function RecordBurst({ layout, simple }: { layout: GameLayout; simple: boolean }) {
  const { progress, finished } = useVisualProgress(visualTiming.record, true);
  const opacity = useDerivedValue(() => Math.max(0, 1 - progress.value * 4) * 0.65);
  const flash = useDerivedValue(() => Math.max(0, 1 - progress.value * 8) * 0.11);
  const { boardSize, boardRadius, cell } = layout;
  const origins = useMemo(() => [0.14, 0.35, 0.65, 0.86].map((part, i) => ({
    x: boardSize * part,
    y: cell * (0.35 + (i % 2) * 0.35),
    color: 8,
    delay: i * 0.04,
  })), [boardSize, cell]);
  if (finished) return null;
  return (
    <Group>
      {!simple && <RoundedRect x={0} y={0} width={boardSize} height={boardSize} r={boardRadius}
        color="#FFDD8C" opacity={flash} />}
      <RoundedRect x={1} y={1} width={boardSize - 2} height={boardSize - 2} r={boardRadius}
        style="stroke" strokeWidth={2} color="#FFF2B4" opacity={opacity} />
      <ParticleSystem origins={origins} progress={progress} cell={cell} count={simple ? 10 : 34}
        limit={simple ? 10 : 34} spread={2.1} />
    </Group>
  );
}
