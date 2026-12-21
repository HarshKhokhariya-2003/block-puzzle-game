import React from 'react';
import { Group, LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { getBlockPalette } from './palette';
import { blockMetrics, type BlockLook } from './renderingUtils';

export interface BlockProps extends BlockLook {
  /** Top-left of the block in canvas pixels. */
  x: number;
  y: number;
  /** Side length of the block face. */
  size: number;
  colorIndex: number;
  opacity?: number;
}

/**
 * The one block design used everywhere (board, tray, drag preview, animations).
 * Layers, back to front: soft drop shadow, dark bottom edge, gradient face lit from the
 * top-left, thin inner border, and a glossy top-left highlight. Shadows are plain offset
 * translucent shapes (no blur) so they stay cheap on older GPUs.
 */
export const Block = React.memo(function BlockImpl({
  x,
  y,
  size,
  colorIndex,
  opacity = 1,
  radius,
  borderWidth,
  highlight,
  shadow,
  scale,
}: BlockProps) {
  const p = getBlockPalette(colorIndex);
  const m = blockMetrics(size, { radius, borderWidth, highlight, shadow, scale });
  const half = size / 2;
  return (
    <Group
      opacity={opacity}
      transform={[
        { translateX: x + half },
        { translateY: y + half },
        { scale: m.scale },
        { translateX: -half },
        { translateY: -half },
      ]}
    >
      {m.shadow > 0 && (
        <RoundedRect
          x={0}
          y={size * 0.07}
          width={size}
          height={size}
          r={m.radius}
          color={`rgba(0,0,0,${0.3 * m.shadow})`}
        />
      )}
      <RoundedRect x={0} y={0} width={size} height={size} r={m.radius} color={p.dark} />
      <RoundedRect x={0} y={0} width={size} height={m.faceHeight} r={m.radius}>
        <LinearGradient start={vec(0, 0)} end={vec(size * 0.7, m.faceHeight)} colors={[p.light, p.base]} />
      </RoundedRect>
      {m.borderWidth > 0 && (
        <RoundedRect
          x={m.borderWidth / 2}
          y={m.borderWidth / 2}
          width={size - m.borderWidth}
          height={m.faceHeight - m.borderWidth}
          r={Math.max(0, m.radius - m.borderWidth / 2)}
          style="stroke"
          strokeWidth={m.borderWidth}
          color="rgba(255,255,255,0.16)"
        />
      )}
      {m.highlight > 0 && (
        <RoundedRect
          x={size * 0.12}
          y={size * 0.08}
          width={size * 0.52}
          height={size * 0.17}
          r={size * 0.085}
          color={`rgba(255,255,255,${0.4 * m.highlight})`}
        />
      )}
    </Group>
  );
});
