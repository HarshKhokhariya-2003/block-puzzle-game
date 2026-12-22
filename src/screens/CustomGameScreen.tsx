import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GradientBackground } from '../components/common/GradientBackground';
import { Icon } from '../components/common/Icon';
import { PrimaryButton } from '../components/common/PrimaryButton';
import { GameConfirmation } from '../components/modals/GameConfirmation';
import { DifficultyCards } from '../components/custom/DifficultyCards';
import { GridPreview } from '../components/custom/GridPreview';
import { GridSizePicker } from '../components/custom/GridSizePicker';
import { useSettingsStore } from '../store/settingsStore';
import { useGameStore } from '../store/gameStore';
import { colors, radii, spacing, typography } from '../theme';
import { cabinet } from '../theme/colors';
import { DEFAULT_CUSTOM_BOARD_SIZE, isSupportedBoardSize } from '../game/engine/config';

type Props = NativeStackScreenProps<RootStackParamList, 'CustomGame'>;

/**
 * Configure the difficulty and board size of a custom game.
 * The last choice is remembered in settings and used as the default next time.
 */
export function CustomGameScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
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
          <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={12} onPress={() => navigation.goBack()}>
            <Icon name="back" size={24} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.title}>CUSTOM GAME</Text>
          <View style={styles.spacer} />
        </View>

        <Text style={styles.section}>DIFFICULTY</Text>
        <DifficultyCards value={difficulty} onChange={d => setSetting('customDifficulty', d)} />

        <Text style={styles.section}>BOARD</Text>
        <View style={styles.boardCard}>
          <GridPreview size={boardSize} />
          <View style={styles.picker}>
            <GridSizePicker value={boardSize} onChange={n => setSetting('customBoardSize', n)} />
          </View>
        </View>

        <PrimaryButton label="START GAME" onPress={requestStart} style={styles.start} disabled={!ready} />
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
  screen: { flexGrow: 1, paddingHorizontal: spacing.lg, gap: spacing.md, alignSelf: 'center', width: '100%', maxWidth: 560 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: colors.textPrimary, fontSize: typography.size.lg, fontWeight: '900', letterSpacing: 2 },
  spacer: { width: 24 },
  section: { color: colors.textSecondary, fontSize: typography.size.xs, fontWeight: '900', letterSpacing: 1.5, marginTop: spacing.sm },
  boardCard: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md,
    borderRadius: radii.lg, backgroundColor: cabinet.inset, borderWidth: 1, borderColor: cabinet.edge,
  },
  picker: { flex: 1, justifyContent: 'center' },
  start: { alignSelf: 'center', marginTop: spacing.sm },
});
