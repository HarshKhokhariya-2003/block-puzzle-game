import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, interpolate, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Icon } from '../common/Icon';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { colors, radii, spacing, typography } from '../../theme';
import { cabinet, hudColors } from '../../theme/colors';

function RecordBadge({ motion }: { motion: boolean }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 1900);
    return () => clearTimeout(timer);
  }, []);
  return visible ? (
    <Animated.Text entering={motion ? FadeIn.duration(140) : undefined}
      exiting={motion ? FadeOut.duration(180) : undefined}
      accessibilityLiveRegion="polite" style={styles.badge}>
      NEW BEST
    </Animated.Text>
  ) : null;
}

export const BestScoreDisplay = React.memo(function BestScoreDisplayImpl({ best, recordMove }: {
  best: number;
  recordMove?: number | null;
}) {
  const motion = useMotionEnabled();
  const previous = useRef({ best, recordMove });
  const scale = useSharedValue(1);
  const pulse = useAnimatedStyle(() => ({
    transform: [
      { perspective: 420 },
      { rotateY: `${interpolate(scale.value, [1, 1.13], [0, -18])}deg` },
      { scale: scale.value },
    ],
  }));

  useEffect(() => {
    const record = recordMove != null && previous.current.recordMove !== recordMove;
    const increased = best > previous.current.best;
    previous.current = { best, recordMove };
    scale.value = motion && (increased || record)
      ? withSequence(withTiming(record ? 1.13 : 1.045, { duration: 120 }), withTiming(1, { duration: 210 }))
      : 1;
  }, [best, motion, recordMove, scale]);

  return (
    <Animated.View style={[styles.row, pulse]}>
      <View style={styles.pill} accessible accessibilityLabel={`Best score ${best}`}>
        <View style={styles.medal}>
          <Icon name="trophy" size={16} color={cabinet.buttonInk} />
        </View>
        <Text style={styles.label}>BEST</Text>
        <Text adjustsFontSizeToFit numberOfLines={1} style={styles.text}>{best.toLocaleString()}</Text>
      </View>
      {recordMove != null && <RecordBadge key={recordMove} motion={motion} />}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, maxWidth: '100%' },
  pill: {
    flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    backgroundColor: hudColors.well, borderColor: '#FFE1A153',
    borderWidth: 1, borderBottomWidth: 3, borderBottomColor: '#513C28', borderRadius: radii.pill,
    paddingHorizontal: spacing.md, paddingVertical: 3,
  },
  medal: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: cabinet.buttonLight },
  label: { fontSize: 10, letterSpacing: 0.75, fontWeight: '900', color: colors.textSecondary },
  text: { flexShrink: 1, color: cabinet.scoreGold, fontSize: typography.size.md, fontWeight: '900', fontVariant: ['tabular-nums'] },
  badge: {
    backgroundColor: colors.accent, color: colors.bgTop, fontSize: 9, fontWeight: '900',
    letterSpacing: 0.35, borderRadius: radii.pill, paddingHorizontal: spacing.xs, paddingVertical: 2,
  },
});
