import React from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors, radii, shadows, spacing, springs, typography } from '../../theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function PrimaryButton({ label, onPress, variant = 'primary', disabled, style }: Props) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => (scale.value = withSpring(0.94, springs.press))}
      onPressOut={() => (scale.value = withSpring(1, springs.release))}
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
  primary: { backgroundColor: colors.block.orange, borderBottomColor: '#C25E0F' },
  secondary: { backgroundColor: colors.surfaceAlt, borderBottomColor: colors.surface },
  disabled: { opacity: 0.45 },
  label: { color: colors.textPrimary, fontSize: typography.size.lg, fontWeight: '900', letterSpacing: 0.5 },
  labelSecondary: { color: colors.textSecondary },
});
