import React from 'react';
import { LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { cabinet, colors } from '../../theme/colors';

interface Props {
  size: number;
  radius: number;
}

/** Board container: navy gradient body, hairline outer border, soft top-edge light. */
export const BoardBackground = React.memo(function BoardBackgroundImpl({ size, radius }: Props) {
  return (
    <>
      <RoundedRect x={0} y={0} width={size} height={size} r={radius}>
        <LinearGradient start={vec(0, 0)} end={vec(size * 0.34, size)}
          colors={[cabinet.edge, colors.surfaceAlt, cabinet.bottomLip]} positions={[0, 0.33, 1]} />
      </RoundedRect>
      <RoundedRect
        x={3} y={3} width={size - 6} height={size - 7} r={Math.max(0, radius - 3)}>
        <LinearGradient start={vec(0, 2)} end={vec(0, size)}
          colors={['#293856', '#172138', '#1C2742']} />
      </RoundedRect>
      <RoundedRect x={radius} y={2} width={size - radius * 2} height={1} r={0.5} color="#D4E1FF50" />
    </>
  );
});
