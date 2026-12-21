import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GradientBackground } from '../components/common/GradientBackground';
import { LogoMark } from '../components/common/LogoMark';
import { FloatingBlocks } from '../components/common/FloatingBlocks';
import { PrimaryButton } from '../components/common/PrimaryButton';
import { IconButton } from '../components/common/IconButton';
import { BestScoreCard } from '../components/common/BestScoreCard';
import { spacing } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <GradientBackground>
      <FloatingBlocks />
      <View style={[styles.container, { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={styles.top}>
          <LogoMark />
        </View>
        <View style={styles.middle}>
          <BestScoreCard />
          <PrimaryButton label="PLAY" style={styles.play} onPress={() => navigation.navigate('Game', { mode: 'classic' })} />
        </View>
        {__DEV__ && (
          <PrimaryButton label="Dev preview" variant="secondary" onPress={() => navigation.navigate('DevPreview')} />
        )}
        <View style={styles.bottom}>
          <IconButton icon="stats" accessibilityLabel="Statistics" onPress={() => navigation.navigate('Statistics')} />
          <IconButton icon="settings" accessibilityLabel="Settings" onPress={() => navigation.navigate('Settings')} />
        </View>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.xl },
  top: { alignItems: 'center' },
  middle: { alignItems: 'center', gap: spacing.xl, width: '100%' },
  play: { minWidth: 220, paddingVertical: spacing.xl },
  bottom: { flexDirection: 'row', gap: spacing.xl },
});
