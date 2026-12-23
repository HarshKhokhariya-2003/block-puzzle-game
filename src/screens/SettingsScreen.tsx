import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GradientBackground } from '../components/common/GradientBackground';
import { IconButton } from '../components/common/IconButton';
import { PrimaryButton } from '../components/common/PrimaryButton';
import { PreferencesPanel } from '../components/common/PreferencesPanel';
import { useSettingsStore } from '../store/settingsStore';
import { useStatsStore } from '../store/statsStore';
import { showAdPrivacyOptions, useAdConsent } from '../services/ads/adMob';
import { colors, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

export function SettingsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const resetSettings = useSettingsStore(s => s.resetSettings);
  const resetStats = useStatsStore(s => s.resetStats);
  const hasAdPrivacyOptions = useAdConsent(state => state.privacyOptionsRequired);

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
      <ScrollView contentContainerStyle={[styles.container, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.header}>
          <IconButton icon="back" accessibilityLabel="Back" onPress={() => navigation.goBack()} />
          <Text style={styles.title}>Settings</Text>
          <View style={styles.spacer} />
        </View>
        <PreferencesPanel />
        {hasAdPrivacyOptions && (
          <PrimaryButton label="Ad privacy options" variant="secondary"
            onPress={() => { showAdPrivacyOptions().catch(() => Alert.alert('Ad privacy options unavailable')); }} />
        )}
        <PrimaryButton label="Reset progress" variant="secondary" onPress={confirmReset} />
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: spacing.lg, gap: spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  spacer: { width: 52 },
  title: { color: colors.textPrimary, fontSize: typography.size.xl, fontWeight: '900' },
});
