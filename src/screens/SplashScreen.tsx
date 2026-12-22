import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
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
    }
    // Stores hydrate from AsyncStorage in the background; the splash does not wait on them.
    const t = setTimeout(() => navigation.replace('Home'), duration + 100);
    return () => clearTimeout(t);
  }, [motion, duration, fade, bar, navigation]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value, transform: [{ scale: 0.92 + 0.08 * fade.value }] }));
  const barStyle = useAnimatedStyle(() => ({ width: `${bar.value * 100}%` }));

  return (
    <GradientBackground>
      <FloatingBlocks />
      <View style={styles.center}>
        <Animated.View style={fadeStyle}>
          <LogoMark />
        </Animated.View>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, barStyle]} />
        </View>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  track: { marginTop: 36, width: '42%', height: 6, borderRadius: 3, backgroundColor: cabinet.inset, borderWidth: 1,
    borderColor: cabinet.subtleEdge, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.accent, borderRadius: 3 },
});
