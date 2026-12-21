import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useStatsStore } from '../../store/statsStore';
import { colors, radii, spacing, typography } from '../../theme';

export function BestScoreCard() {
  const best = useStatsStore(s => s.bestScore);
  return (
    <View style={styles.card} accessibilityLabel={`Best score ${best}`}>
      <Text style={styles.label}>BEST SCORE</Text>
      <Text style={styles.value}>{best.toLocaleString()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xxl,
    borderRadius: radii.lg,
    backgroundColor: 'rgba(26,38,99,0.85)',
    borderWidth: 2,
    borderColor: colors.surfaceAlt,
  },
  label: { color: colors.textSecondary, fontSize: typography.size.xs, fontWeight: '700', letterSpacing: 2 },
  value: { color: colors.accent, fontSize: typography.size.score, fontWeight: '900' },
});
