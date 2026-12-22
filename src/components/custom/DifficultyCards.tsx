import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type { Difficulty } from '../../game/engine/config';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { colors, radii, spacing, typography } from '../../theme';
import { cabinet } from '../../theme/colors';
import { springs } from '../../theme/gameTokens';

export const DIFFICULTY_INFO: Readonly<Record<Difficulty, { title: string; description: string; color: string; pips: number }>> = {
  easy: {
    title: 'EASY',
    description: 'Forgiving. Small, simple pieces come up often.',
    color: colors.block.green,
    pips: 1,
  },
  medium: {
    title: 'MEDIUM',
    description: 'Balanced. A mix of simple and tricky shapes.',
    color: colors.accent,
    pips: 2,
  },
  hard: {
    title: 'HARD',
    description: 'Demanding. Large, awkward pieces and less help.',
    color: colors.block.red,
    pips: 3,
  },
};

const ORDER: readonly Difficulty[] = ['easy', 'medium', 'hard'];

interface Props {
  value: Difficulty;
  onChange: (difficulty: Difficulty) => void;
}

/** Three difficulty cards in a row. The selected card lifts and takes its difficulty colour. */
export function DifficultyCards({ value, onChange }: Props) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {ORDER.map(d => (
        <DifficultyCard key={d} difficulty={d} selected={d === value} onPress={() => onChange(d)} />
      ))}
    </View>
  );
}

function DifficultyCard({ difficulty, selected, onPress }: { difficulty: Difficulty; selected: boolean; onPress: () => void }) {
  const info = DIFFICULTY_INFO[difficulty];
  const motion = useMotionEnabled();
  const lift = useSharedValue(selected ? 1 : 0);
  const press = useSharedValue(1);

  useEffect(() => {
    lift.value = motion ? withSpring(selected ? 1 : 0, springs.pop) : selected ? 1 : 0;
  }, [lift, motion, selected]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: -4 * lift.value }, { scale: press.value }],
    opacity: 0.6 + 0.4 * lift.value,
  }));

  const onPressIn = () => {
    press.value = motion ? withSpring(0.96, springs.press) : 1;
  };
  const onPressOut = () => {
    press.value = motion ? withSpring(1, springs.release) : 1;
  };

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${info.title} difficulty. ${info.description}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.cardSlot}
    >
      <Animated.View
        style={[
          styles.card,
          { borderColor: selected ? info.color : cabinet.edge, borderBottomColor: selected ? info.color : cabinet.inset },
          selected && styles.selectedFill,
          animated,
        ]}
      >
        <View style={styles.pips}>
          {Array.from({ length: info.pips }, (_, i) => (
            <View key={i} style={[styles.pip, { backgroundColor: info.color, borderBottomColor: shade(info.color) }]} />
          ))}
        </View>
        <Text style={[styles.title, { color: selected ? info.color : colors.textPrimary }]}>{info.title}</Text>
        <Text style={styles.description}>{info.description}</Text>
      </Animated.View>
    </Pressable>
  );
}

/** A darker edge for the 3D look of each block: the same colour at 60% brightness. */
function shade(hex: string): string {
  const channel = (start: number) => Math.round(parseInt(hex.slice(start, start + 2), 16) * 0.6);
  return `rgb(${channel(1)},${channel(3)},${channel(5)})`;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, width: '100%' },
  cardSlot: { flex: 1 },
  card: {
    flex: 1,
    minHeight: 150,
    padding: spacing.sm,
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 2,
    borderBottomWidth: 5,
    backgroundColor: cabinet.inset,
  },
  selectedFill: { backgroundColor: 'rgba(255,255,255,0.06)' },
  pips: { flexDirection: 'row', gap: 3, height: 26, alignItems: 'flex-end' },
  pip: { width: 18, height: 18, borderRadius: 4, borderBottomWidth: 4 },
  title: { fontSize: typography.size.md, fontWeight: '900', letterSpacing: 1.5, marginTop: spacing.xs },
  description: { color: colors.textSecondary, fontSize: typography.size.xs, textAlign: 'center', lineHeight: 15 },
});
