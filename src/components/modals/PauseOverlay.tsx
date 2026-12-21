import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '../common/PrimaryButton';
import { colors, radii, spacing, typography } from '../../theme';

interface Props {
  onResume: () => void;
  onHome: () => void;
}

/** Minimal pause card. The full pause modal (settings toggles, restart) comes in Phase 6. */
export function PauseOverlay({ onResume, onHome }: Props) {
  return (
    <View style={styles.backdrop} accessibilityViewIsModal>
      <View style={styles.card}>
        <Text style={styles.title}>Paused</Text>
        <PrimaryButton label="Resume" onPress={onResume} />
        <PrimaryButton label="Home" variant="secondary" onPress={onHome} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center' },
  card: {
    width: '78%',
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.surfaceAlt,
  },
  title: { color: colors.textPrimary, fontSize: typography.size.xl, fontWeight: '900', textAlign: 'center' },
});
