import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GradientBackground } from '../components/common/GradientBackground';
import { IconButton } from '../components/common/IconButton';
import { useStatsStore } from '../store/statsStore';
import { formatDuration } from '../utils/format';
import { colors, spacing, typography } from '../theme';
import { cabinetStyles } from '../theme/cabinetStyles';
import { prepareTestAds } from '../services/ads/testAds';

type Props = NativeStackScreenProps<RootStackParamList, 'Statistics'>;

export function StatisticsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const focused = useIsFocused();
  const [canShowAd, setCanShowAd] = useState(false);
  const [adFailed, setAdFailed] = useState(false);
  useEffect(() => {
    if (!focused || !__DEV__) return;
    let active = true;
    prepareTestAds().then(allowed => { if (active) setCanShowAd(allowed); });
    return () => { active = false; };
  }, [focused]);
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
      <ScrollView contentContainerStyle={[styles.container, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.header}>
          <IconButton icon="back" accessibilityLabel="Back" onPress={() => navigation.goBack()} />
          <Text style={styles.title}>Statistics</Text>
          <View style={styles.spacer} />
        </View>
        <View style={styles.list}>
          {rows.map(([label, value], index) => (
            <View key={label} style={[cabinetStyles.panel, styles.row, index === 0 && styles.feature]}>
              <Text style={styles.label}>{label}</Text>
              <Text style={[styles.value, index === 0 && styles.featureValue]}>{value}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
      {focused && canShowAd && !adFailed && width - insets.left - insets.right >= 320 && (
        <View style={[styles.ad, { paddingBottom: insets.bottom + spacing.sm }]}>
          <BannerAd unitId={TestIds.BANNER} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
            requestOptions={{ requestNonPersonalizedAdsOnly: true }}
            onAdFailedToLoad={() => setAdFailed(true)} />
        </View>
      )}
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  spacer: { width: 52 },
  title: { color: colors.textPrimary, fontSize: typography.size.xl, fontWeight: '900' },
  list: { gap: spacing.md, marginTop: spacing.xl },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  label: { color: colors.textSecondary, fontSize: typography.size.md, fontWeight: '700', flexShrink: 1 },
  value: { color: colors.textPrimary, fontSize: typography.size.md, fontWeight: '900', fontVariant: ['tabular-nums'] },
  feature: { minHeight: 92 },
  featureValue: { color: colors.accent, fontSize: typography.size.xl },
  ad: { alignItems: 'center', paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.textSecondary },
});
