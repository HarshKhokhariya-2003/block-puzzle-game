import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Icon, type IconName } from '../common/Icon';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { useStatsStore } from '../../store/statsStore';
import { homeTokens } from '../../theme/homeDesignTokens';
import { colors, radii, spacing, typography } from '../../theme';

const COUNT_MS = 650;
const AnimatedStatInput = Animated.createAnimatedComponent(TextInput);

/** Shows a number that eases to each new value; with reduced motion it jumps straight to it. */
export function AnimatedNumber({ value, featured = false }: { value: number; featured?: boolean }) {
  const motion = useMotionEnabled();
  const displayed = useSharedValue(motion ? 0 : value);

  useEffect(() => {
    displayed.value = motion ? withTiming(value, { duration: COUNT_MS, easing: Easing.out(Easing.cubic) }) : value;
    return () => cancelAnimation(displayed);
  }, [displayed, value, motion]);

  const count = useAnimatedProps<TextInputProps & { text: string }>(() => ({
    text: String(Math.round(displayed.value)).replace(/\B(?=(\d{3})+(?!\d))/g, ','),
  }));
  const final = useAnimatedStyle(() => ({ opacity: !motion || Math.round(displayed.value) === value ? 1 : 0 }));
  const counting = useAnimatedStyle(() => ({ opacity: motion && Math.round(displayed.value) !== value ? 1 : 0 }));
  return (
    <View style={styles.number}>
      <Animated.Text adjustsFontSizeToFit numberOfLines={1} style={[styles.value, featured && styles.featureValue, final]}>
        {value.toLocaleString()}
      </Animated.Text>
      <AnimatedStatInput accessible={false} importantForAccessibility="no" editable={false} caretHidden
        pointerEvents="none" underlineColorAndroid="transparent" animatedProps={count}
        style={[styles.value, featured && styles.featureValue, styles.counter, counting]} />
    </View>
  );
}

interface TileProps { icon: IconName; label: string; value: number; accent: string; featured?: boolean; onPress?: () => void }

function Tile({ icon, label, value, accent, featured = false, onPress }: TileProps) {
  const content = (
    <>
      <View style={[styles.iconWell, { backgroundColor: `${accent}26` }]}>
        <Icon name={icon} size={18} color={accent} />
      </View>
      <AnimatedNumber value={value} featured={featured} />
      <Text style={[styles.label, { color: accent }]}>{label}</Text>
    </>
  );
  const style = [styles.tile, featured && styles.feature, { borderBottomColor: accent }];
  if (!onPress) return <View style={style} accessible accessibilityLabel={`${label} ${value}`}>{content}</View>;
  return (
    <Pressable style={({ pressed }) => [style, pressed && styles.pressed]} onPress={onPress}
      accessibilityRole="button" accessibilityLabel={`${label} ${value}, open statistics`}>
      {content}
    </Pressable>
  );
}

/** Compact strip of lifetime numbers, read straight from the persisted stats store. */
export const PlayerStatistics = React.memo(function PlayerStatisticsImpl({ onOpen }: { onOpen?: () => void }) {
  const bestScore = useStatsStore(s => s.bestScore);
  const gamesPlayed = useStatsStore(s => s.gamesPlayed);
  const linesCleared = useStatsStore(s => s.linesCleared);
  return (
    <View style={styles.row}>
      <Tile icon="trophy" label="BEST SCORE" value={bestScore} accent={colors.accent} featured onPress={onOpen} />
      <Tile icon="games" label="GAMES" value={gamesPlayed} accent={colors.block.cyan} onPress={onOpen} />
      <Tile icon="lines" label="LINES" value={linesCleared} accent={colors.block.green} onPress={onOpen} />
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, width: '100%' },
  tile: {
    flex: 1, alignItems: 'center', gap: 2,
    paddingVertical: spacing.sm, borderRadius: radii.md,
    backgroundColor: homeTokens.surface.tile, borderWidth: 1, borderColor: homeTokens.surface.cardBorder,
    borderBottomWidth: 3,
  },
  iconWell: { width: 28, height: 28, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  feature: { flex: 1.5, backgroundColor: '#322C3F', borderTopColor: '#927754' },
  featureValue: { color: colors.accent, fontSize: typography.size.xl },
  number: { alignSelf: 'stretch' },
  counter: { ...StyleSheet.absoluteFill, padding: 0 },
  value: { color: colors.textPrimary, fontSize: typography.size.lg, fontWeight: '900', textAlign: 'center', fontVariant: ['tabular-nums'], textShadowColor: 'rgba(0,0,0,0.35)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 },
  label: { color: colors.textSecondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.8 },
});
