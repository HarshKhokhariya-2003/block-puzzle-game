import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, radii } from '../../theme';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { useIsFocused } from '@react-navigation/native';

type Spec = { left: `${number}%`; top: `${number}%`; size: number; color: string; delay: number; rot: number };

const SPECS: Spec[] = [
  { left: '6%', top: '8%', size: 34, color: colors.block.blue, delay: 0, rot: -12 },
  { left: '82%', top: '12%', size: 28, color: colors.block.yellow, delay: 300, rot: 14 },
  { left: '72%', top: '38%', size: 22, color: colors.block.pink, delay: 650, rot: -8 },
  { left: '10%', top: '44%', size: 26, color: colors.block.green, delay: 450, rot: 10 },
  { left: '86%', top: '68%', size: 32, color: colors.block.purple, delay: 150, rot: -16 },
  { left: '14%', top: '78%', size: 30, color: colors.block.red, delay: 800, rot: 12 },
];

function Floater({ spec, animate }: { spec: Spec; animate: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!animate) {
      t.value = 0;
      return;
    }
    t.value = withDelay(
      spec.delay,
      withRepeat(withSequence(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 2400, easing: Easing.inOut(Easing.sin) })), -1),
    );
    return () => cancelAnimation(t);
  }, [animate, spec.delay, t]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -10 * t.value }, { rotate: `${spec.rot + 6 * t.value}deg` }],
  }));
  return (
    <Animated.View
      style={[
        styles.block,
        { left: spec.left, top: spec.top, width: spec.size, height: spec.size, backgroundColor: spec.color },
        style,
      ]}
    />
  );
}

/** Decorative drifting blocks. Purely visual; ignores touches; static when motion is reduced. */
export function FloatingBlocks() {
  const motion = useMotionEnabled();
  const focused = useIsFocused();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {SPECS.map((s, i) => (
        <Floater key={i} spec={s} animate={motion && focused} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { position: 'absolute', borderRadius: radii.sm, opacity: 0.55, borderBottomWidth: 3, borderBottomColor: 'rgba(0,0,0,0.25)' },
});
