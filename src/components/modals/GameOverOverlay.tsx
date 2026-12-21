import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '../common/PrimaryButton';
import { colors, radii, spacing, typography } from '../../theme';

interface Props {
  score: number;
  best: number;
  onRestart: () => void;
  onHome: () => void;
}

/** Minimal game-over card so a finished game is visible; the full results screen comes in a later phase. */
export function GameOverOverlay({ score, best, onRestart, onHome }: Props) {
  return (
    <View style={styles.backdrop} accessibilityViewIsModal>
      <View style={styles.card}>
        <Text style={styles.title}>Game Over</Text>
        <Text style={styles.score}>{score}</Text>
        <Text style={styles.best}>Best {best}</Text>
        <PrimaryButton label="Play again" onPress={onRestart} />
        <PrimaryButton label="Home" variant="secondary" onPress={onHome} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center' },
  card: {
    width: '78%',
    gap: spacing.md,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.surfaceAlt,
  },
  title: { color: colors.textPrimary, fontSize: typography.size.xl, fontWeight: '900', textAlign: 'center' },
  score: { color: colors.textPrimary, fontSize: 48, fontWeight: '900', textAlign: 'center' },
  best: { color: colors.textSecondary, fontSize: typography.size.md, fontWeight: '700', textAlign: 'center' },
});
