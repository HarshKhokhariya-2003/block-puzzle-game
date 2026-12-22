import React from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors, radii, shadows, spacing, springs, typography } from '../../theme';
import { cabinet } from '../../theme/colors';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function PrimaryButton({ label, onPress, variant = 'primary', disabled, style }: Props) {
  const scale = useSharedValue(1);
  const motion = useMotionEnabled();
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => (scale.value = motion ? withSpring(0.97, springs.press) : 1)}
      onPressOut={() => (scale.value = motion ? withSpring(1, springs.release) : 1)}
    >
      <Animated.View
        style={[
          styles.base,
          primary ? styles.primary : styles.secondary,
          disabled && styles.disabled,
          animated,
          style,
        ]}
      >
        <Text style={[styles.label, !primary && styles.labelSecondary]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xxl,
    borderRadius: radii.pill,
    alignItems: 'center',
    borderBottomWidth: 5,
    ...shadows.soft,
  },
  primary: { backgroundColor: cabinet.buttonFace, borderTopWidth: 1, borderTopColor: cabinet.buttonLight, borderBottomColor: cabinet.buttonLip },
  secondary: { backgroundColor: colors.surfaceAlt, borderTopWidth: 1, borderTopColor: cabinet.edge, borderBottomColor: cabinet.inset },
  disabled: { opacity: 0.45 },
  label: { color: cabinet.buttonInk, fontSize: typography.size.lg, fontWeight: '900', letterSpacing: 0.5 },
  labelSecondary: { color: colors.textPrimary },
});
