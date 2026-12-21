import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '../../theme';

/** Shows the current consecutive-clear combo; the slot keeps its size when empty so the HUD never shifts. */
export const ComboIndicator = React.memo(function ComboIndicatorImpl({ combo }: { combo: number }) {
  return (
    <View style={styles.slot}>
      {combo > 0 && (
        <View style={styles.chip} accessibilityLabel={`Combo ${combo}`}>
          <Text style={styles.label}>COMBO</Text>
          <Text style={styles.value}>x{combo}</Text>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  slot: { width: 64, alignItems: 'flex-end' },
  chip: {
    alignItems: 'center',
    backgroundColor: colors.block.orange,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderBottomWidth: 3,
    borderBottomColor: '#C25E0F',
  },
  label: { color: 'rgba(255,255,255,0.85)', fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  value: { color: colors.textPrimary, fontSize: typography.size.lg, fontWeight: '900', lineHeight: 22 },
});
