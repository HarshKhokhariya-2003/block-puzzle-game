import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useSettingsStore } from '../../store/settingsStore';
import { colors, spacing, typography } from '../../theme';
import { cabinetStyles } from '../../theme/cabinetStyles';
import { cabinet, hudColors } from '../../theme/colors';

const preferences = [
  ['sound', 'Sound effects'],
  ['music', 'Background music'],
  ['haptics', 'Haptics'],
  ['reducedMotion', 'Reduced motion'],
  ['lowEffects', 'Low effects mode'],
] as const;

export function PreferencesPanel() {
  const settings = useSettingsStore();
  return (
    <View style={[cabinetStyles.well, styles.panel]}>
      {preferences.map(([key, label], index) => (
        <View key={key} style={[styles.row, index > 0 && styles.divider]}>
          <Text style={styles.label}>{label}</Text>
          <Switch accessibilityLabel={label} value={settings[key]}
            onValueChange={value => settings.setSetting(key, value)}
            trackColor={{ false: hudColors.edge, true: hudColors.mintEdge }}
            thumbColor={settings[key] ? hudColors.mint : colors.textSecondary}
            ios_backgroundColor={hudColors.edge} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, minHeight: 48 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: cabinet.subtleEdge },
  label: { flexShrink: 1, color: colors.textPrimary, fontSize: typography.size.sm, fontWeight: '700' },
});
