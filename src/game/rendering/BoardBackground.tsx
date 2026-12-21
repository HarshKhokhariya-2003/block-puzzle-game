import React from 'react';
import { LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { colors } from '../../theme';

interface Props {
  size: number;
  radius: number;
}

/** Board container: navy gradient body, hairline outer border, soft top-edge light. */
export const BoardBackground = React.memo(function BoardBackgroundImpl({ size, radius }: Props) {
  return (
    <>
      <RoundedRect x={0} y={0} width={size} height={size} r={radius}>
        <LinearGradient start={vec(0, 0)} end={vec(0, size)} colors={[colors.surfaceAlt, colors.boardBg]} />
      </RoundedRect>
      <RoundedRect
        x={1}
        y={1}
        width={size - 2}
        height={size - 2}
        r={radius}
        style="stroke"
        strokeWidth={2}
        color="rgba(255,255,255,0.12)"
      />
      <RoundedRect x={radius * 0.5} y={2} width={size - radius} height={2} r={1} color="rgba(255,255,255,0.10)" />
    </>
  );
});
