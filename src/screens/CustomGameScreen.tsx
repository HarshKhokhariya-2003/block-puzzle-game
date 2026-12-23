import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GradientBackground } from '../components/common/GradientBackground';
import { IconButton } from '../components/common/IconButton';
import { PrimaryButton } from '../components/common/PrimaryButton';
import { GameConfirmation } from '../components/modals/GameConfirmation';
import { DifficultyCards } from '../components/custom/DifficultyCards';
import { GridPreview } from '../components/custom/GridPreview';
import { GridSizePicker } from '../components/custom/GridSizePicker';
import { useSettingsStore } from '../store/settingsStore';
import { useGameStore } from '../store/gameStore';
import { colors, radii, spacing, typography } from '../theme';
import { cabinet } from '../theme/colors';
import { cabinetStyles } from '../theme/cabinetStyles';
import { DEFAULT_CUSTOM_BOARD_SIZE, isSupportedBoardSize } from '../game/engine/config';

type Props = NativeStackScreenProps<RootStackParamList, 'CustomGame'>;

/**
 * Configure the difficulty and board size of a custom game.
 * The last choice is remembered in settings and used as the default next time.
 */
export function CustomGameScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const previewEdge = Math.min(132, Math.max(80, Math.round(width * 0.31)));
  const savedBoardSize = useSettingsStore(s => s.customBoardSize);
  const boardSize = isSupportedBoardSize(savedBoardSize) ? savedBoardSize : DEFAULT_CUSTOM_BOARD_SIZE;
  const difficulty = useSettingsStore(s => s.customDifficulty);
  const setSetting = useSettingsStore(s => s.setSetting);
  const ready = useGameStore(s => s.savedGameReady);
  const loadSavedGame = useGameStore(s => s.loadSavedGame);
  const [confirmStart, setConfirmStart] = useState(false);
  useEffect(() => { loadSavedGame(); }, [loadSavedGame]);

  const start = () => navigation.navigate('Game', { mode: 'custom', boardSize, difficulty });
  const requestStart = () => {
    const current = useGameStore.getState();
    if (!current.savedGameReady) return;
    if (current.savedGame) setConfirmStart(true);
    else start();
  };

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[styles.screen, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.lg }]}
      >
        <View style={styles.header}>
          <IconButton icon="back" accessibilityLabel="Back" onPress={() => navigation.goBack()} />
          <Text accessibilityRole="header" style={styles.title}>Custom Game</Text>
          <View style={styles.spacer} />
        </View>

        <View style={styles.group}>
          <View style={[cabinetStyles.panel, styles.boardCard]}>
            <GridPreview size={boardSize} edge={previewEdge} />
            <View style={styles.boardSummary}>
              <Text accessibilityRole="header" style={styles.section}>BOARD PREVIEW</Text>
              <Text style={styles.boardSize}>{boardSize} × {boardSize}</Text>
            </View>
          </View>
          <View style={styles.sliderCard}>
            <GridSizePicker value={boardSize} onChange={n => setSetting('customBoardSize', n)} />
          </View>
        </View>

        <View style={styles.group}>
          <Text accessibilityRole="header" style={styles.section}>DIFFICULTY</Text>
          <DifficultyCards value={difficulty} onChange={d => setSetting('customDifficulty', d)} />
        </View>

        <PrimaryButton label="Start game" onPress={requestStart} style={styles.start} disabled={!ready} />
      </ScrollView>
      {confirmStart && (
        <GameConfirmation title="Start a custom game?" message="This replaces your saved game."
          confirmLabel="Start game" onCancel={() => setConfirmStart(false)} onConfirm={() => {
            setConfirmStart(false);
            start();
          }} />
      )}
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, paddingHorizontal: spacing.lg, gap: spacing.lg, alignSelf: 'center', width: '100%', maxWidth: 560 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: colors.textPrimary, fontSize: typography.size.xl, fontWeight: '900' },
  spacer: { width: 52 },
  group: { gap: spacing.md },
  section: { color: colors.textSecondary, fontSize: typography.size.xs, fontWeight: '900', letterSpacing: 1.5 },
  boardCard: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.md,
  },
  boardSummary: { flex: 1, alignItems: 'center', gap: spacing.xs },
  boardSize: { color: colors.accent, fontSize: typography.size.xl, fontWeight: '900', fontVariant: ['tabular-nums'] },
  sliderCard: { padding: spacing.md, borderRadius: radii.lg, backgroundColor: cabinet.inset, borderWidth: 1, borderColor: cabinet.subtleEdge },
  start: { marginTop: spacing.xs },
});
