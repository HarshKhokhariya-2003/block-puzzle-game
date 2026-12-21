import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GradientBackground } from '../components/common/GradientBackground';
import { IconButton } from '../components/common/IconButton';
import { useStatsStore } from '../store/statsStore';
import { formatDuration } from '../utils/format';
import { colors, radii, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Statistics'>;

export function StatisticsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const s = useStatsStore();
  const rows: [string, string][] = [
    ['Best score', s.bestScore.toLocaleString()],
    ['Games played', String(s.gamesPlayed)],
    ['Blocks placed', s.blocksPlaced.toLocaleString()],
    ['Lines cleared', s.linesCleared.toLocaleString()],
    ['Highest combo', `x${s.highestCombo}`],
    ['Total play time', formatDuration(s.playTimeMs)],
  ];
  return (
    <GradientBackground>
      <View style={[styles.container, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.header}>
          <IconButton icon="back" accessibilityLabel="Back" onPress={() => navigation.goBack()} />
          <Text style={styles.title}>Statistics</Text>
          <View style={styles.spacer} />
        </View>
        <View style={styles.list}>
          {rows.map(([label, value]) => (
            <View key={label} style={styles.row}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.value}>{value}</Text>
            </View>
          ))}
        </View>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  spacer: { width: 52 },
  title: { color: colors.textPrimary, fontSize: typography.size.xl, fontWeight: '900' },
  list: { gap: spacing.md, marginTop: spacing.xl },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(26,38,99,0.85)',
    borderRadius: radii.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  label: { color: colors.textSecondary, fontSize: typography.size.md, fontWeight: '700' },
  value: { color: colors.textPrimary, fontSize: typography.size.md, fontWeight: '900' },
});
