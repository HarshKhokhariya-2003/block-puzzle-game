import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { colors, radii, spacing, typography } from '../../theme';
import { hudColors } from '../../theme/colors';

/** A steady HUD slot with a short pulse when the consecutive-clear streak increases. */
export const ComboIndicator = React.memo(function ComboIndicatorImpl({ combo, multiplier }: { combo: number; multiplier: number }) {
  const motion = useMotionEnabled();
  const previous = useRef(0);
  const scale = useSharedValue(1);
  const flare = useSharedValue(0);
  const chipStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 420 }, { rotateY: `${interpolate(scale.value, [1, 1.12], [0, 15])}deg` }, { scale: scale.value }],
  }));
  const flareStyle = useAnimatedStyle(() => ({ opacity: flare.value }));

  useEffect(() => {
    const increased = combo > previous.current;
    previous.current = combo;
    if (!motion || combo === 0) {
      scale.value = 1;
      flare.value = 0;
    } else if (increased) {
      scale.value = withSequence(
        withTiming(1.12, { duration: 110, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 180, easing: Easing.inOut(Easing.quad) }),
      );
      flare.value = withSequence(withTiming(0.28, { duration: 95 }), withTiming(0, { duration: 240 }));
    }
  }, [combo, flare, motion, scale]);

  return (
    <View style={styles.slot}>
      {combo > 0 && (
        <Animated.View accessible accessibilityLabel={`Combo ${combo}, multiplier ${multiplier}`} style={[styles.chip, chipStyle]}>
          <Animated.View pointerEvents="none" style={[styles.flare, flareStyle]} />
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.value}>x{multiplier}</Text>
          <Text style={styles.label}>COMBO</Text>
        </Animated.View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  slot: { width: 62, alignItems: 'flex-end' },
  chip: {
    alignItems: 'center', overflow: 'hidden', minWidth: 57, marginRight: 1,
    backgroundColor: '#21483F', borderRadius: radii.sm, borderTopLeftRadius: 19, borderBottomRightRadius: 19,
    paddingHorizontal: spacing.sm, paddingVertical: spacing.xs,
    borderWidth: 1, borderColor: hudColors.mintEdge, borderTopColor: hudColors.mint, borderBottomWidth: 4, borderBottomColor: '#0B2524',
  },
  flare: { ...StyleSheet.absoluteFill, backgroundColor: colors.textPrimary },
  label: { color: colors.textSecondary, fontSize: 9, fontWeight: '900', letterSpacing: 0.65 },
  value: { color: hudColors.mint, fontSize: typography.size.xl, fontWeight: '900', lineHeight: 28,
    fontVariant: ['tabular-nums'], textAlign: 'center', width: '100%' },
});
