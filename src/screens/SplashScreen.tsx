import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GradientBackground } from '../components/common/GradientBackground';
import { LogoMark } from '../components/common/LogoMark';
import { FloatingBlocks } from '../components/common/FloatingBlocks';
import { useMotionEnabled } from '../hooks/useMotionEnabled';
import { colors, timings } from '../theme';
import { cabinet } from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export function SplashScreen({ navigation }: Props) {
  const motion = useMotionEnabled();
  const fade = useSharedValue(motion ? 0 : 1);
  const bar = useSharedValue(motion ? 0 : 1);
  const duration = motion ? timings.splash : 250;

  useEffect(() => {
    if (motion) {
      fade.value = withTiming(1, { duration: timings.slow });
      bar.value = withTiming(1, { duration, easing: Easing.out(Easing.cubic) });
    } else {
      fade.value = 1;
      bar.value = 1;
    }
    // Stores hydrate from AsyncStorage in the background; the splash does not wait on them.
    const t = setTimeout(() => navigation.replace('Home'), duration + 100);
    return () => {
      clearTimeout(t);
      cancelAnimation(fade);
      cancelAnimation(bar);
    };
  }, [motion, duration, fade, bar, navigation]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.25 + fade.value * 0.75,
    transform: [{ scale: 0.86 + fade.value * 0.14 }],
  }));
  const barStyle = useAnimatedStyle(() => ({ width: `${bar.value * 100}%` }));

  return (
    <GradientBackground>
      <FloatingBlocks />
      <View style={styles.center}>
        <Animated.View pointerEvents="none" style={[styles.halo, haloStyle]}>
          <View style={styles.innerHalo} />
        </Animated.View>
        <LogoMark />
        <View style={styles.track}>
          <Animated.View style={[styles.fill, barStyle]} />
        </View>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  halo: {
    position: 'absolute', width: 248, height: 248, borderRadius: 124, marginTop: -115,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(149,169,255,0.18)',
    backgroundColor: 'rgba(76,107,255,0.07)',
  },
  innerHalo: {
    width: 204, height: 204, borderRadius: 102, borderWidth: 1,
    borderColor: 'rgba(149,169,255,0.15)', backgroundColor: 'rgba(76,107,255,0.08)',
  },
  track: { marginTop: 32, width: 136, height: 6, borderRadius: 3, backgroundColor: cabinet.inset, borderWidth: 1,
    borderColor: cabinet.subtleEdge, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.accent, borderRadius: 3 },
});
