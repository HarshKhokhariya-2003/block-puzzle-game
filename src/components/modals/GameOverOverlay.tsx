import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '../common/PrimaryButton';
import { Icon } from '../common/Icon';
import { GameDialog } from './GameDialog';
import { colors, radii, spacing, typography } from '../../theme';
import { cabinetStyles } from '../../theme/cabinetStyles';

interface Props {
  score: number;
  best: number;
  lines: number;
  combo: number;
  newBest: boolean;
  onRestart: () => void;
  onHome: () => void;
}

export function GameOverOverlay({ score, best, lines, combo, newBest, onRestart, onHome }: Props) {
  return (
    <GameDialog>
      <Text accessibilityRole="header" style={styles.title}>Game over</Text>
      {newBest && (
        <View style={styles.record} accessible accessibilityLabel="New best score">
          <Icon name="trophy" size={17} color={colors.accent} />
          <Text style={styles.recordText}>New best</Text>
        </View>
      )}
      <View style={[cabinetStyles.well, styles.result]}>
        <Text style={styles.label}>Final score</Text>
        <Text style={styles.score}>{score.toLocaleString()}</Text>
        <Text style={styles.best}>Best {best.toLocaleString()}</Text>
      </View>
      <View style={styles.stats}>
        <View style={[cabinetStyles.well, styles.stat]}><Text style={styles.value}>{lines}</Text><Text style={styles.label}>Lines cleared</Text></View>
        <View style={[cabinetStyles.well, styles.stat]}><Text style={styles.value}>{combo}</Text><Text style={styles.label}>Best combo</Text></View>
      </View>
      <PrimaryButton label="Play again" onPress={onRestart} />
      <PrimaryButton label="Home" variant="secondary" onPress={onHome} />
    </GameDialog>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.textPrimary, fontSize: typography.size.xl, fontWeight: '900', textAlign: 'center' },
  record: {
    alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    borderRadius: radii.pill, backgroundColor: 'rgba(255,200,61,0.12)', paddingHorizontal: spacing.md, paddingVertical: spacing.xs,
  },
  recordText: { color: colors.accent, fontSize: typography.size.sm, fontWeight: '900' },
  result: { alignItems: 'center', padding: spacing.md },
  label: { color: colors.textSecondary, fontSize: typography.size.sm, fontWeight: '700', textAlign: 'center' },
  score: { color: colors.textPrimary, fontSize: typography.size.score, fontWeight: '900', fontVariant: ['tabular-nums'] },
  best: { color: colors.accent, fontSize: typography.size.md, fontWeight: '800' },
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, alignItems: 'center', padding: spacing.sm },
  value: { color: colors.textPrimary, fontSize: typography.size.lg, fontWeight: '900' },
});
