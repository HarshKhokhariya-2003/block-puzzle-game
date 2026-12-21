import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { Canvas, LinearGradient, Rect, vec } from '@shopify/react-native-skia';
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
      </Canvas>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1, backgroundColor: colors.bgTop } });
