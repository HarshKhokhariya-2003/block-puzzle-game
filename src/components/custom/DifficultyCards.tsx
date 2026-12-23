import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type { Difficulty } from '../../game/engine/config';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { colors, radii, spacing, typography } from '../../theme';
import { cabinet } from '../../theme/colors';
import { springs } from '../../theme/gameTokens';

export const DIFFICULTY_INFO: Readonly<Record<Difficulty, { title: string; description: string; color: string }>> = {
  easy: {
    title: 'EASY',
    description: 'Forgiving. Small, simple pieces come up often.',
    color: colors.block.green,
  },
  medium: {
    title: 'MEDIUM',
    description: 'Balanced. A mix of simple and tricky shapes.',
    color: colors.accent,
  },
  hard: {
    title: 'HARD',
    description: 'Demanding. Large, awkward pieces and less help.',
    color: colors.block.red,
  },
};

const ORDER: readonly Difficulty[] = ['easy', 'medium', 'hard'];
const PIECE_CELLS = {
  easy: [{ top: 15, left: 15 }],
  medium: [{ top: 15, left: 7 }, { top: 15, left: 23 }],
  hard: [{ top: 7, left: 7 }, { top: 23, left: 7 }, { top: 23, left: 23 }],
} as const;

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
    transform: [{ translateY: -2 * lift.value }, { scale: press.value }],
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
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.cardSlot}
    >
      <Animated.View
        style={[
          styles.card,
          selected && {
            borderColor: info.color,
            borderBottomColor: shade(info.color),
            backgroundColor: colors.surfaceAlt,
          },
          animated,
        ]}
      >
        <View style={[styles.marker, selected && { borderColor: info.color }]} pointerEvents="none">
          {selected && <View style={[styles.markerDot, { backgroundColor: info.color }]} />}
        </View>
        <View style={[styles.pieceWell, { backgroundColor: `${info.color}1F` }]} pointerEvents="none">
          {PIECE_CELLS[difficulty].map(({ top, left }) => (
            <View key={`${top}:${left}`} style={[styles.cell, {
              top, left, backgroundColor: info.color, borderBottomColor: shade(info.color),
            }]} />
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
    minHeight: 148,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: cabinet.subtleEdge,
    borderBottomWidth: 4,
    borderBottomColor: cabinet.bottomLip,
    backgroundColor: colors.surface,
  },
  marker: {
    position: 'absolute', top: 8, right: 8, width: 14, height: 14, borderRadius: 7,
    borderWidth: 1, borderColor: cabinet.edge, alignItems: 'center', justifyContent: 'center',
  },
  markerDot: { width: 6, height: 6, borderRadius: 3 },
  pieceWell: { width: 44, height: 44, borderRadius: radii.md },
  cell: {
    position: 'absolute', width: 14, height: 14, borderRadius: 4,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.42)', borderBottomWidth: 3,
  },
  title: { fontSize: typography.size.md, fontWeight: '900', letterSpacing: 0.5, marginTop: spacing.xs },
  description: { color: colors.textSecondary, fontSize: typography.size.xs, textAlign: 'center', lineHeight: 15 },
});
