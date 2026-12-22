import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GradientBackground } from '../components/common/GradientBackground';
import { FloatingBlocks } from '../components/common/FloatingBlocks';
import { PrimaryButton } from '../components/common/PrimaryButton';
import { Icon } from '../components/common/Icon';
import { Extruded3DText } from '../components/game/Extruded3DText';
import { BoardHero } from '../components/home/BoardHero';
import { PlayButton } from '../components/home/PlayButton';
import { GameModesSection } from '../components/home/GameModesSection';
import { PlayerStatistics } from '../components/home/PlayerStatistics';
import { useMotionEnabled } from '../hooks/useMotionEnabled';
import { useGameStore } from '../store/gameStore';
import { homeTokens } from '../theme/homeDesignTokens';
import { colors, radii, spacing, typography } from '../theme';
import { hudColors } from '../theme/colors';
import { cabinetStyles } from '../theme/cabinetStyles';
import { GameConfirmation } from '../components/modals/GameConfirmation';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

/**
 * The board illustration takes the spare height. Short screens can scroll to the last row.
 */
export function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const motion = useMotionEnabled();
  const saved = useGameStore(s => s.savedGame);
  const ready = useGameStore(s => s.savedGameReady);
  const [confirmNewGame, setConfirmNewGame] = useState(false);
  const loadSavedGame = useGameStore(s => s.loadSavedGame);
  useEffect(() => { loadSavedGame(); }, [loadSavedGame]);

  const play = () => navigation.navigate('Game', { mode: 'classic' });
  const start = () => {
    if (!saved) play();
    else setConfirmNewGame(true);
  };
  const continueGame = () => {
    if (saved) navigation.navigate('Game', { mode: saved.state.mode, resume: true });
  };

  // Sections rise in sequence; with reduced motion they appear at once.
  const enter = (index: number) => (motion
    ? FadeInDown.delay(index * homeTokens.entrance.staggerMs).duration(homeTokens.entrance.durationMs)
    : undefined);
  const playWidth = Math.min(240, windowWidth - spacing.xl * 2);
  const compact = windowHeight < 760;

  return (
    <GradientBackground>
      <FloatingBlocks />
      <ScrollView contentContainerStyle={[styles.screen, { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.lg }]}>
        <Animated.View entering={enter(0)} style={styles.wordmark}>
          <Extruded3DText text="BLOCK" fontSize={compact ? 30 : 40} face={colors.textPrimary} side="#354773" depth={7} />
          <Extruded3DText text="PUZZLE" fontSize={compact ? 24 : 31} face={colors.accent} side="#99512A" depth={6} />
        </Animated.View>

        {__DEV__ && (
          <Pressable style={[styles.devButton, { top: insets.top + 8 }]} onPress={() => navigation.navigate('DevPreview')} accessibilityRole="button" accessibilityLabel="Open dev preview">
            <Text style={styles.devText}>DEV</Text>
          </Pressable>
        )}

        <Animated.View entering={motion ? FadeInUp.duration(700) : undefined} style={styles.hero}>
          <BoardHero />
        </Animated.View>

        <Animated.View entering={enter(1)} style={styles.actions}>
          <PlayButton label={saved ? 'CONTINUE' : 'PLAY'} onPress={saved ? continueGame : start} width={playWidth} />
          {saved && (
            <PrimaryButton label="New game" variant="secondary" style={[styles.secondary, { width: playWidth * 0.86 }]}
              disabled={!ready} onPress={start} />
          )}
        </Animated.View>

        <Animated.View entering={enter(2)} style={styles.shortcuts}>
          <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Statistics')}
            style={({ pressed }) => [cabinetStyles.panel, styles.shortcut, pressed && styles.pressed]}>
            <Icon name="stats" size={19} color={colors.block.cyan} />
            <Text style={styles.shortcutLabel}>Statistics</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Settings')}
            style={({ pressed }) => [cabinetStyles.panel, styles.shortcut, pressed && styles.pressed]}>
            <Icon name="settings" size={19} color={colors.accent} />
            <Text style={styles.shortcutLabel}>Settings</Text>
          </Pressable>
        </Animated.View>

        <Animated.View entering={enter(3)} style={styles.section}>
          <PlayerStatistics />
        </Animated.View>

        <Animated.View entering={enter(4)} style={styles.section}>
          <GameModesSection />
        </Animated.View>
      </ScrollView>
      {confirmNewGame && (
        <GameConfirmation title="Start a new game?" message="This replaces your saved game."
          confirmLabel="New game" onCancel={() => setConfirmNewGame(false)} onConfirm={() => {
            setConfirmNewGame(false);
            play();
          }} />
      )}
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, paddingHorizontal: spacing.lg, gap: spacing.md, alignSelf: 'center', width: '100%', maxWidth: 560 },
  wordmark: { alignItems: 'center', gap: 0 },
  devButton: { position: 'absolute', right: spacing.lg, zIndex: 2, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: colors.surface },
  devText: { color: colors.textSecondary, fontSize: typography.size.xs, fontWeight: '800', letterSpacing: 1 },
  hero: { flex: 1, width: '100%', minHeight: 150 },
  actions: { alignItems: 'center', gap: spacing.md, width: '100%' },
  secondary: {
    minHeight: 48, justifyContent: 'center', paddingVertical: spacing.sm, paddingHorizontal: spacing.md,
    borderRadius: radii.md, backgroundColor: hudColors.well, borderColor: hudColors.edge,
    borderTopColor: hudColors.edge, borderBottomColor: hudColors.edge, borderWidth: 1, borderBottomWidth: 1,
    elevation: 0, shadowOpacity: 0,
  },
  shortcuts: { flexDirection: 'row', gap: spacing.sm },
  shortcut: { flex: 1, minHeight: 48, flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', gap: spacing.sm, padding: spacing.xs, borderRadius: 12 },
  shortcutLabel: { color: colors.textPrimary, fontSize: typography.size.sm, fontWeight: '800', flexShrink: 1 },
  pressed: { opacity: 0.82 },
  section: { width: '100%' },
});
