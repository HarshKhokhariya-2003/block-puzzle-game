import React, { useEffect, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { colors, radii } from '../../theme';
import { cabinet } from '../../theme/colors';
import { springs } from '../../theme/gameTokens';

interface Props {
  /** Cells per side of the board being previewed. */
  size: number;
  /** Square edge length of the preview, in points. */
  edge?: number;
}

/** Which cells of the preview show a placed block, so the preview looks like a real board. */
function isBlockCell(row: number, col: number): boolean {
  return (row * 3 + col * 5) % 7 === 0 || (row + col * 2) % 9 === 4;
}

/** Paths for an n x n grid: empty slots and sample blocks, built once per size. */
function buildGrid(n: number, edge: number) {
  const pitch = edge / n;
  const inset = pitch * 0.12;
  const radius = Math.max(1, pitch * 0.2);
  const empty = Skia.PathBuilder.Make();
  const blocks = Skia.PathBuilder.Make();
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      const rect = Skia.XYWHRect(col * pitch + inset, row * pitch + inset, pitch - inset * 2, pitch - inset * 2);
      const rr = Skia.RRectXY(rect, radius, radius);
      if (isBlockCell(row, col)) blocks.addRRect(rr);
      else empty.addRRect(rr);
    }
  }
  return { empty: empty.build(), blocks: blocks.build() };
}

/**
 * Small Skia preview of the chosen board size. Cell density changes with the size, and the
 * preview springs in whenever the size changes (no spring with reduced motion).
 */
export function GridPreview({ size, edge = 132 }: Props) {
  const motion = useMotionEnabled();
  const pop = useSharedValue(1);
  const paths = useMemo(() => buildGrid(size, edge), [size, edge]);

  useEffect(() => {
    if (!motion) {
      pop.value = 1;
      return;
    }
    pop.value = 0.94;
    pop.value = withSpring(1, springs.pop);
  }, [size, motion, pop]);

  const animated = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <Animated.View style={[styles.frame, { width: edge + 16, height: edge + 16 }, animated]}>
      <Canvas style={{ width: edge, height: edge }}>
        <Path path={paths.empty} color={cabinet.inset} />
        <Path path={paths.blocks} color={colors.block.cyan} />
      </Canvas>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.lg,
    backgroundColor: cabinet.edge,
    borderBottomWidth: 4,
    borderBottomColor: cabinet.inset,
  },
});
