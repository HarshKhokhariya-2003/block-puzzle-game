import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import type { RootStackParamList } from '../types/navigation';
import { GradientBackground } from '../components/common/GradientBackground';
import { FloatingBlocks } from '../components/common/FloatingBlocks';
import { PrimaryButton } from '../components/common/PrimaryButton';
import { Icon } from '../components/common/Icon';
import { APP_NAME, APP_WORDMARK } from '../constants';
import { Extruded3DText } from '../components/game/Extruded3DText';
import { BoardHero } from '../components/home/BoardHero';
import { PlayButton } from '../components/home/PlayButton';
import { GameModesSection } from '../components/home/GameModesSection';
import { PlayerStatistics } from '../components/home/PlayerStatistics';
import { useMotionEnabled } from '../hooks/useMotionEnabled';
import { useGameStore } from '../store/gameStore';
import { useDailyStore } from '../store/dailyStore';
import { localDateKey } from '../game/daily';
import { homeTokens } from '../theme/homeDesignTokens';
import { colors, radii, spacing, typography } from '../theme';
import { hudColors } from '../theme/colors';
import { cabinetStyles } from '../theme/cabinetStyles';
import { GameConfirmation } from '../components/modals/GameConfirmation';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const blockWordEntrance = FadeInDown.springify().damping(19).stiffness(180);
const patchWordEntrance = FadeInUp.delay(110).springify().damping(17).stiffness(170);

/**
 * The board illustration takes the spare height. Short screens can scroll to the last row.
 */
export function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const motion = useMotionEnabled();
  const saved = useGameStore(s => s.savedGame);
  const ready = useGameStore(s => s.savedGameReady);
  // An action that would replace the saved game waits here until the player confirms.
  const [pendingStart, setPendingStart] = useState<(() => void) | null>(null);
  const [today, setToday] = useState(localDateKey);
  const [dailyReady, setDailyReady] = useState(useDailyStore.persist.hasHydrated);
  // undefined: today's daily not started; null: started but unfinished; otherwise the finished result.
  const dailyEntry = useDailyStore(s => s.results[today]);
  const dailyActive = useDailyStore(s => s.activeDate);
  const loadSavedGame = useGameStore(s => s.loadSavedGame);
  useEffect(() => { loadSavedGame(); }, [loadSavedGame]);
  useEffect(() => {
    const unsubscribe = useDailyStore.persist.onFinishHydration(() => setDailyReady(true));
    setDailyReady(useDailyStore.persist.hasHydrated());
    return unsubscribe;
  }, []);
  useFocusEffect(useCallback(() => {
    const refreshDate = () => setToday(localDateKey());
    refreshDate();
    const id = setInterval(refreshDate, 1000);
    return () => clearInterval(id);
  }, []));

  const requestStart = (action: () => void) => {
    const current = useGameStore.getState();
    if (!current.savedGameReady) return;
    if (current.savedGame) setPendingStart(() => action);
    else action();
  };
  const play = () => navigation.navigate('Game', { mode: 'classic' });
  const start = () => requestStart(play);

  // The daily challenge is one attempt per local date. Only an unfinished attempt from today can be resumed.
  const dailyResumable = dailyEntry === null && dailyActive === today && saved?.state.mode === 'daily';
  const dailyEnabled = ready && dailyReady && (dailyEntry === undefined || dailyResumable);
  const canContinue = saved != null && (saved.state.mode !== 'daily' || (dailyReady && dailyResumable));
  const dailyHint = dailyEntry
    ? `Score ${dailyEntry.score.toLocaleString()}`
    : dailyEntry === null ? (dailyResumable ? 'Resume' : 'Attempt used') : 'Play today';
  const openDaily = () => {
    if (!dailyEnabled) return;
    const date = localDateKey();
    const daily = useDailyStore.getState();
    if (daily.activeDate === date && daily.results[date] === null && saved?.state.mode === 'daily') {
      navigation.navigate('Game', { mode: 'daily', resume: true });
    } else if (!(date in daily.results)) {
      requestStart(() => navigation.navigate('Game', { mode: 'daily' }));
    }
  };
  const openTimed = () => requestStart(() => navigation.navigate('Game', { mode: 'timed' }));
  const continueGame = () => {
    if (ready && canContinue && saved) navigation.navigate('Game', { mode: saved.state.mode, resume: true });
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
        <Animated.View style={styles.wordmark} accessible accessibilityRole="header" accessibilityLabel={APP_NAME}>
          <Animated.View entering={motion ? blockWordEntrance : undefined}>
            <Extruded3DText text={APP_WORDMARK[0]} fontSize={compact ? 30 : 40} face={colors.textPrimary} side="#354773" depth={7} />
          </Animated.View>
          <Animated.View entering={motion ? patchWordEntrance : undefined}>
            <Extruded3DText text={APP_WORDMARK[1]} fontSize={compact ? 24 : 31} face={colors.accent} side="#99512A" depth={6} />
          </Animated.View>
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
          <PlayButton label={canContinue ? 'CONTINUE' : 'PLAY'} onPress={canContinue ? continueGame : start} width={playWidth}
            disabled={!ready || (saved?.state.mode === 'daily' && !dailyReady)} />
          {canContinue && (
            <PrimaryButton label="New game" variant="secondary" style={[styles.secondary, { width: playWidth * 0.86 }]}
              disabled={!ready} onPress={start} />
          )}
        </Animated.View>

        <Animated.View entering={enter(2)} style={styles.shortcuts}>
          <Pressable accessibilityRole="button" accessibilityLabel="Custom game" onPress={() => navigation.navigate('CustomGame')}
            style={({ pressed }) => [cabinetStyles.panel, styles.shortcut, pressed && styles.pressed]}>
            <Icon name="games" size={19} color={colors.block.purple} />
            <Text style={styles.shortcutLabel}>Custom</Text>
          </Pressable>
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
          <PlayerStatistics onOpen={() => navigation.navigate('Statistics')} />
        </Animated.View>

        <Animated.View entering={enter(4)} style={styles.section}>
          <GameModesSection dailyHint={dailyHint} dailyEnabled={dailyEnabled} timedEnabled={ready} onDaily={openDaily} onTimed={openTimed} />
        </Animated.View>
      </ScrollView>
      {pendingStart && (
        <GameConfirmation title="Start a new game?" message="This replaces your saved game."
          confirmLabel="New game" onCancel={() => setPendingStart(null)} onConfirm={() => {
            const action = pendingStart;
            setPendingStart(null);
            action();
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
