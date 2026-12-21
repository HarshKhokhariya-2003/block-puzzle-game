import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Icon, type IconName } from './Icon';
import { colors, radii, springs } from '../../theme';

type Props = { icon: IconName; onPress: () => void; accessibilityLabel: string; style?: StyleProp<ViewStyle> };

export function IconButton({ icon, onPress, accessibilityLabel, style }: Props) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onPressIn={() => (scale.value = withSpring(0.9, springs.press))}
      onPressOut={() => (scale.value = withSpring(1, springs.release))}
      hitSlop={8}
    >
      <Animated.View style={[styles.base, anim, style]}>
        <Icon name={icon} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 4,
    borderBottomColor: colors.surface,
  },
});
