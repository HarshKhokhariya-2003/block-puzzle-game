import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Icon, type IconName } from './Icon';
import { colors, radii, springs } from '../../theme';
import { cabinet } from '../../theme/colors';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';

type Props = { icon: IconName; onPress: () => void; accessibilityLabel: string; style?: StyleProp<ViewStyle>; iconColor?: string };

export function IconButton({ icon, onPress, accessibilityLabel, style, iconColor }: Props) {
  const scale = useSharedValue(1);
  const motion = useMotionEnabled();
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onPressIn={() => (scale.value = motion ? withSpring(0.93, springs.press) : 1)}
      onPressOut={() => (scale.value = motion ? withSpring(1, springs.release) : 1)}
      hitSlop={8}
    >
      <Animated.View style={[styles.base, anim, style]}>
        <Icon name={icon} color={iconColor} />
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
    borderBottomColor: cabinet.bottomLip,
    borderTopWidth: 1,
    borderTopColor: cabinet.edge,
  },
});
