import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Icon, type IconName } from '../common/Icon';
import { homeTokens } from '../../theme/homeDesignTokens';
import { colors, radii, springs, typography } from '../../theme';

interface Props {
  title: string;
  icon: IconName;
  accent: string;
  tint: string;
  /** Not built yet: shown dimmed with a SOON badge, and cannot be pressed. */
  comingSoon?: boolean;
  onPress?: () => void;
}

/** Compact 3D tile for a game mode. Presses sink and tip back in perspective. */
export const GameModeCard = React.memo(function GameModeCardImpl({ title, icon, accent, tint, comingSoon = false, onPress }: Props) {
  const press = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [
      { perspective: 700 },
      { rotateX: `${12 * press.value}deg` },
      { scale: 1 - 0.04 * press.value },
    ],
  }));
  const enabled = !comingSoon && !!onPress;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={comingSoon ? `${title}, coming soon` : title}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={onPress}
      onPressIn={() => (press.value = withSpring(1, springs.press))}
      onPressOut={() => (press.value = withSpring(0, springs.release))}
      style={styles.wrap}
    >
      <Animated.View style={[styles.tile, { borderBottomColor: accent }, comingSoon && styles.dim, style]}>
        <View style={[styles.iconWell, { backgroundColor: tint }]}>
          <Icon name={icon} size={24} color={accent} />
        </View>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {comingSoon && (
          <View style={styles.badge}><Text style={styles.badgeText}>SOON</Text></View>
        )}
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  tile: {
    alignItems: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 6,
    borderRadius: radii.md, backgroundColor: homeTokens.surface.card,
    borderWidth: 1, borderColor: homeTokens.surface.cardBorder, borderBottomWidth: 4,
  },
  dim: { opacity: 0.6 },
  iconWell: { width: 40, height: 40, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.textPrimary, fontSize: 12, fontWeight: '800', fontFamily: typography.family },
  badge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: radii.pill, backgroundColor: colors.surfaceAlt },
  badgeText: { color: colors.textSecondary, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
});
