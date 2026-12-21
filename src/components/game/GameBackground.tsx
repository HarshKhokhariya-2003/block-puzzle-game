import React from 'react';
import { StyleSheet, View, useWindowDimensions, type ViewProps } from 'react-native';
import { Canvas, LinearGradient, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { colors } from '../../theme';

/**
 * Static game background: deep navy gradient, a soft blue glow behind the board, and a few
 * faint rounded squares. One cheap canvas, no blur, no animation loop.
 */
export const GameBackground = React.memo(function GameBackgroundImpl({ children, style, ...rest }: ViewProps) {
  const { width, height } = useWindowDimensions();
  const s = Math.min(width, height) * 0.16;
  return (
    <View style={[styles.fill, style]} {...rest}>
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        <Rect x={0} y={0} width={width} height={height}>
          <LinearGradient start={vec(0, 0)} end={vec(width * 0.3, height)} colors={[colors.bgTop, colors.bgMid, colors.bgBottom]} />
        </Rect>
        <Rect x={0} y={0} width={width} height={height}>
          <RadialGradient c={vec(width / 2, height * 0.42)} r={width * 0.95} colors={['rgba(76,107,255,0.26)', 'rgba(76,107,255,0)']} />
        </Rect>
        <RoundedRect x={width * 0.06} y={height * 0.14} width={s} height={s} r={s * 0.22} color="rgba(255,255,255,0.035)" />
        <RoundedRect x={width * 0.74} y={height * 0.2} width={s * 0.7} height={s * 0.7} r={s * 0.16} color="rgba(255,255,255,0.03)" />
        <RoundedRect x={width * 0.8} y={height * 0.78} width={s} height={s} r={s * 0.22} color="rgba(255,255,255,0.03)" />
        <RoundedRect x={width * 0.04} y={height * 0.84} width={s * 0.6} height={s * 0.6} r={s * 0.14} color="rgba(255,255,255,0.03)" />
      </Canvas>
      {children}
    </View>
  );
});

const styles = StyleSheet.create({ fill: { flex: 1, backgroundColor: colors.bgTop } });
