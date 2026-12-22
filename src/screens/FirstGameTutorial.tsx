import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/common/PrimaryButton';
import { GameBackground } from '../components/game/GameBackground';
import { GameInteractionLayer } from '../components/game/GameInteractionLayer';
import { computeGameLayout } from '../game/layout/boardLayout';
import { createTutorialGame, placeTutorialBlock, tutorialTarget } from '../game/tutorial';
import type { MoveSuccess, Tray } from '../game/types/game.types';
import { useSettingsStore } from '../store/settingsStore';
import { colors, spacing, typography } from '../theme';

const emptyTray: Tray = [null, null, null];
const headerExtra = 40;
const footerHeight = 64;

export function FirstGameTutorial({ onFinish }: { onFinish: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const lowEffects = useSettingsStore(s => s.lowEffects);
  const [practice] = useState(createTutorialGame);
  const [move, setMove] = useState<MoveSuccess | null>(null);
  const placed = useRef<MoveSuccess | null>(null);
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const layout = useMemo(() => computeGameLayout({
    width, height, insetTop: insets.top + headerExtra, insetBottom: insets.bottom + footerHeight,
  }), [width, height, insets.top, insets.bottom]);
  const place = useCallback((slot: number, row: number, col: number) => {
    if (placed.current) return { ok: false as const, state: placed.current.state, reason: 'busy' as const };
    const result = placeTutorialBlock(practice, slot, row, col);
    if (result.ok) {
      placed.current = result;
      setMove(result);
    }
    return result;
  }, [practice]);
  const measureArea = useCallback((event: LayoutChangeEvent) => {
    const { x, y } = event.nativeEvent.layout;
    setOrigin(current => current?.x === x && current.y === y ? current : { x, y });
  }, []);

  return (
    <GameBackground>
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom, paddingHorizontal: layout.margin }]}>
        <View style={[styles.header, { minHeight: layout.headerHeight + headerExtra }]}>
          <Text style={styles.title} accessibilityRole="header">{move ? 'Line cleared!' : 'Clear your first line'}</Text>
          <Text
            style={styles.instructions}
            accessibilityLiveRegion="polite"
            accessibilityActions={move ? undefined : [{ name: 'activate', label: 'Place the block in the highlighted square' }]}
            onAccessibilityAction={move ? undefined : () => place(tutorialTarget.slot, tutorialTarget.row, tutorialTarget.col)}
          >
            {move ? 'Full rows and columns clear to make room for more pieces.'
              : 'Drag the gold block into the highlighted square. Look for the preview, then release.'}
          </Text>
        </View>
        <View style={styles.playArea} onLayout={measureArea}>
          {origin && (
            <GameInteractionLayer
              board={move?.state.board ?? practice.board}
              tray={move ? emptyTray : practice.tray}
              layout={layout}
              enabled={!move}
              place={place}
              screenOffset={origin}
              lowEffects={lowEffects}
              lastMove={move}
              lastClear={move}
              recordMove={null}
              practiceTarget={tutorialTarget}
            />
          )}
        </View>
        <View style={styles.footer}>
          <PrimaryButton label={move ? 'Start game' : 'Skip tutorial'} onPress={onFinish}
            variant={move ? 'primary' : 'secondary'} style={styles.action} />
        </View>
      </View>
    </GameBackground>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  title: { color: colors.textPrimary, fontSize: typography.size.xl, fontWeight: '900', textAlign: 'center' },
  instructions: { color: colors.textSecondary, fontSize: typography.size.md, textAlign: 'center', maxWidth: 360 },
  playArea: { flex: 1 },
  footer: { minHeight: footerHeight, justifyContent: 'center', alignItems: 'center' },
  action: { minWidth: 168, minHeight: 48, justifyContent: 'center', paddingVertical: spacing.sm },
});
