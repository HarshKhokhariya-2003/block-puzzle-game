import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { Canvas, LinearGradient, RadialGradient, Rect, vec } from '@shopify/react-native-skia';
import { useWindowDimensions } from 'react-native';
import { colors } from '../../theme';

/** Full-screen Skia gradient used behind every screen. */
export function GradientBackground({ children, style, ...rest }: ViewProps) {
  const { width, height } = useWindowDimensions();
  return (
    <View style={[styles.fill, style]} {...rest}>
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        <Rect x={0} y={0} width={width} height={height}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(width * 0.4, height)}
            colors={[colors.bgTop, colors.bgMid, colors.bgBottom]}
          />
        </Rect>
        <Rect x={0} y={0} width={width} height={height}>
          <RadialGradient c={vec(width * 0.42, height * 0.27)} r={Math.max(width, height * 0.63)}
            colors={['#516FC645', '#516FC61A', '#516FC600']} positions={[0, 0.44, 1]} />
        </Rect>
      </Canvas>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1, backgroundColor: colors.bgTop } });
