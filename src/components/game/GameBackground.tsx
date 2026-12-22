import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, type ViewProps } from 'react-native';
import { Canvas, Circle, Group, RadialGradient, Rect, vec } from '@shopify/react-native-skia';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { colors } from '../../theme';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { GradientBackground } from '../common/GradientBackground';

function AmbientLight({ width, height }: { width: number; height: number }) {
  const time = useSharedValue(0);
  useEffect(() => {
    time.value = withRepeat(withTiming(1, { duration: 8300, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(time);
  }, [time]);
  const size = width * 0.82;
  const animation = useAnimatedStyle(() => ({
    opacity: 0.53 + time.value * 0.27,
    transform: [{ translateX: width * 0.22 * time.value }, { translateY: -15 * time.value }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.ambient, { top: height * 0.04, left: width * 0.04 }, animation]}>
      <Canvas style={{ width: size, height: size }}>
        <Rect x={0} y={0} width={size} height={size}>
          <RadialGradient c={vec(size / 2, size / 2)} r={size / 2} colors={['#6778FE29', '#6778FE00']} />
        </Rect>
        <Group color="#A9C6FF35">
          <Circle cx={size * 0.3} cy={size * 0.55} r={1.3} />
          <Circle cx={size * 0.82} cy={size * 0.65} r={1.8} />
          <Circle cx={size * 0.68} cy={size * 0.38} r={1.1} />
        </Group>
      </Canvas>
    </Animated.View>
  );
}

export const GameBackground = React.memo(function GameBackgroundImpl({ children, style, ambient, ...rest }: ViewProps & { ambient?: boolean }) {
  const { width, height } = useWindowDimensions();
  const motion = useMotionEnabled();
  return (
    <GradientBackground style={[styles.fill, style]} {...rest}>
      {ambient && motion && <AmbientLight width={width} height={height} />}
      {children}
    </GradientBackground>
  );
});

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bgTop, overflow: 'hidden' },
  ambient: { position: 'absolute' },
});
