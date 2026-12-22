import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Icon, type IconName } from '../common/Icon';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { homeTokens } from '../../theme/homeDesignTokens';
import { colors, radii, springs, spacing, typography } from '../../theme';

export type NavKey = 'home' | 'play' | 'stats' | 'settings';

interface Props {
  active: NavKey;
  onPlay: () => void;
  onStats: () => void;
  onSettings: () => void;
}

/** One tab: a round highlight fades in behind the icon of the active tab; the icon presses in. */
function NavItem({ icon, label, active, onPress }: { icon: IconName; label: string; active: boolean; onPress: () => void }) {
  const motion = useMotionEnabled();
  const highlight = useSharedValue(active ? 1 : 0);
  const press = useSharedValue(1);
  useEffect(() => {
    highlight.value = motion ? withTiming(active ? 1 : 0, { duration: 200 }) : active ? 1 : 0;
  }, [active, motion, highlight]);
  const circleStyle = useAnimatedStyle(() => ({ opacity: highlight.value, transform: [{ scale: 0.85 + 0.15 * highlight.value }] }));
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: press.value }] }));
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={styles.item}
      onPress={onPress}
      onPressIn={() => (press.value = withSpring(0.88, springs.press))}
      onPressOut={() => (press.value = withSpring(1, springs.release))}
      hitSlop={4}
    >
      <View style={styles.iconSlot}>
        <Animated.View style={[styles.circle, circleStyle]} />
        <Animated.View style={iconStyle}>
          <Icon name={icon} size={22} color={active ? colors.accent : colors.textSecondary} />
        </Animated.View>
      </View>
      <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
    </Pressable>
  );
}

/** Floating four-tab bar: a rounded dark panel above the home indicator. */
export const BottomNavigation = React.memo(function BottomNavigationImpl({ active, onPlay, onStats, onSettings }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { marginBottom: Math.max(insets.bottom, spacing.sm) }]}>
      <NavItem icon="home" label="Home" active={active === 'home'} onPress={() => undefined} />
      <NavItem icon="play" label="Play" active={active === 'play'} onPress={onPlay} />
      <NavItem icon="stats" label="Stats" active={active === 'stats'} onPress={onStats} />
      <NavItem icon="settings" label="Settings" active={active === 'settings'} onPress={onSettings} />
    </View>
  );
});

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
    marginTop: spacing.xs, paddingVertical: spacing.sm, paddingHorizontal: spacing.xs,
    backgroundColor: homeTokens.nav.background, borderRadius: radii.lg,
    borderWidth: 1, borderColor: homeTokens.surface.cardBorder,
  },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  iconSlot: { width: 48, height: 40, alignItems: 'center', justifyContent: 'center' },
  circle: { position: 'absolute', width: 48, height: 40, borderRadius: 20, backgroundColor: homeTokens.nav.activePill },
  label: { color: colors.textSecondary, fontSize: 11, fontWeight: '700', letterSpacing: 0.3, fontFamily: typography.family },
  labelActive: { color: colors.accent },
});
