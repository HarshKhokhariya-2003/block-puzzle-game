import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Canvas, LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Icon } from '../common/Icon';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { playHaptic } from '../../services/haptics';
import { useSettingsStore } from '../../store/settingsStore';
import { homeTokens } from '../../theme/homeDesignTokens';
import { springs, typography } from '../../theme';
import { cabinet } from '../../theme/colors';
import { useIsFocused } from '@react-navigation/native';

interface Props {
  label: string;
  onPress: () => void;
  width?: number;
  disabled?: boolean;
}

/** The dominant call to action: a gradient face with a solid lip, a slow idle breath and a spring press. */
export const PlayButton = React.memo(function PlayButtonImpl({ label, onPress, width = 280, disabled = false }: Props) {
  const { height, gradient, lip, breatheScale, breatheMs } = homeTokens.play;
  const faceHeight = height - 7;
  const motion = useMotionEnabled();
  const focused = useIsFocused();
  const hapticsOn = useSettingsStore(s => s.haptics);
  const press = useSharedValue(1);
  const breathe = useSharedValue(0);
  const shine = useSharedValue(0);

  useEffect(() => {
    if (!motion || !focused || disabled) {
      breathe.value = 0;
      shine.value = 0;
      return;
    }
    breathe.value = withRepeat(withTiming(1, { duration: breatheMs, easing: Easing.inOut(Easing.sin) }), -1, true);
    shine.value = withRepeat(
      withSequence(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), withDelay(1800, withTiming(0, { duration: 0 }))),
      -1,
      false,
    );
    return () => {
      cancelAnimation(breathe);
      cancelAnimation(shine);
    };
  }, [disabled, focused, motion, breathe, shine, breatheMs]);

  const style = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateX: `${-4 * breathe.value}deg` }, { scale: press.value * (1 + (breatheScale - 1) * breathe.value) }],
  }));
  const shineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -width + 2.2 * width * shine.value }, { skewX: '-20deg' }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        if (hapticsOn) playHaptic('place');
        onPress();
      }}
      onPressIn={() => (press.value = motion ? withSpring(0.96, springs.press) : 1)}
      onPressOut={() => (press.value = motion ? withSpring(1, springs.release) : 1)}
    >
      <Animated.View style={[styles.shell, { width, height, borderRadius: height / 2, backgroundColor: lip }, disabled && styles.disabled, style]}>
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <RoundedRect x={0} y={0} width={width} height={faceHeight} r={faceHeight / 2}>
            <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={[...gradient]} />
          </RoundedRect>
        </Canvas>
        <View style={styles.gloss} pointerEvents="none" />
        <Animated.View style={[styles.shine, shineStyle]} pointerEvents="none" />
        <View style={[styles.row, { height: faceHeight }]}>
          <Icon name="play" size={24} color={cabinet.buttonInk} />
          <Text style={styles.label}>{label}</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  disabled: { opacity: 0.55 },
  shell: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', shadowColor: '#FF8A2B', shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  gloss: { position: 'absolute', top: 6, left: 18, right: 18, height: '30%', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.22)' },
  shine: { position: 'absolute', top: -10, bottom: -10, width: 46, backgroundColor: 'rgba(255,255,255,0.35)' },
  row: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  label: { color: cabinet.buttonInk, fontSize: 20, fontWeight: '900', letterSpacing: 2, fontFamily: typography.family, includeFontPadding: false },
});
