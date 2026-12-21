import React from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GradientBackground } from '../components/common/GradientBackground';
import { IconButton } from '../components/common/IconButton';
import { PrimaryButton } from '../components/common/PrimaryButton';
import { useSettingsStore, type SettingsState } from '../store/settingsStore';
import { useStatsStore } from '../store/statsStore';
import { colors, radii, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const ROWS: { key: keyof SettingsState; label: string }[] = [
  { key: 'sound', label: 'Sound effects' },
  { key: 'music', label: 'Background music' },
  { key: 'haptics', label: 'Haptics' },
  { key: 'reducedMotion', label: 'Reduced motion' },
  { key: 'lowEffects', label: 'Low effects mode' },
];

export function SettingsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const settings = useSettingsStore();
  const resetSettings = useSettingsStore(s => s.resetSettings);
  const resetStats = useStatsStore(s => s.resetStats);

  const confirmReset = () =>
    Alert.alert('Reset progress?', 'This clears your best score, statistics and settings. It cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: () => {
          resetStats();
          resetSettings();
        },
      },
    ]);

  return (
    <GradientBackground>
      <View style={[styles.container, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.header}>
          <IconButton icon="back" accessibilityLabel="Back" onPress={() => navigation.goBack()} />
          <Text style={styles.title}>Settings</Text>
          <View style={styles.spacer} />
        </View>
        <View style={styles.list}>
          {ROWS.map(r => (
            <View key={r.key} style={styles.row}>
              <Text style={styles.rowLabel}>{r.label}</Text>
              <Switch
                value={settings[r.key]}
                onValueChange={v => settings.setSetting(r.key, v)}
                trackColor={{ false: colors.surface, true: colors.block.green }}
                thumbColor={colors.textPrimary}
              />
            </View>
          ))}
        </View>
        <PrimaryButton label="Reset progress" variant="secondary" onPress={confirmReset} />
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg, justifyContent: 'space-between' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  spacer: { width: 52 },
  title: { color: colors.textPrimary, fontSize: typography.size.xl, fontWeight: '900' },
  list: { gap: spacing.md, flex: 1, marginTop: spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(26,38,99,0.85)',
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  rowLabel: { color: colors.textPrimary, fontSize: typography.size.md, fontWeight: '700' },
});
