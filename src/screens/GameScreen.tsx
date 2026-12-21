import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GameBackground } from '../components/game/GameBackground';
import { GameHUD } from '../components/game/GameHUD';
import { PauseOverlay } from '../components/modals/PauseOverlay';
import { GameInteractionLayer } from '../components/game/GameInteractionLayer';
import { GameOverOverlay } from '../components/modals/GameOverOverlay';
import { computeGameLayout } from '../game/layout/boardLayout';
import { useGameStore } from '../store/gameStore';
import { useSettingsStore } from '../store/settingsStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Game'>;

export function GameScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const layout = useMemo(
    () => computeGameLayout({ width, height, insetTop: insets.top, insetBottom: insets.bottom }),
    [width, height, insets.top, insets.bottom],
  );

  const mode = route.params?.mode ?? 'classic';
  // Selective subscriptions: each piece of the UI re-renders only for the state it shows.
  const startNewGame = useGameStore(s => s.startNewGame);
  const pauseGame = useGameStore(s => s.pauseGame);
  const resumeGame = useGameStore(s => s.resumeGame);
  const board = useGameStore(s => s.board);
  const tray = useGameStore(s => s.tray);
  const score = useGameStore(s => s.score);
  const best = useGameStore(s => s.bestScore);
  const combo = useGameStore(s => s.combo);
  const moveCount = useGameStore(s => s.moveCount);
  const gain = useGameStore(s => (s.lastMove && s.lastMove.ok ? s.lastMove.points.total : 0));
  const paused = useGameStore(s => s.phase === 'paused');
  const ready = useGameStore(s => s.phase === 'ready');
  const gameOver = useGameStore(s => s.phase === 'gameOver');
  const placeBlock = useGameStore(s => s.placeBlock);
  const lowEffects = useSettingsStore(s => s.lowEffects);

  useEffect(() => {
    startNewGame(mode);
  }, [mode, startNewGame]);

  // Show the game-over card shortly after the last piece lands so the final move stays visible.
  const [showGameOver, setShowGameOver] = useState(false);
  useEffect(() => {
    if (!gameOver) {
      setShowGameOver(false);
      return undefined;
    }
    const t = setTimeout(() => setShowGameOver(true), 450);
    return () => clearTimeout(t);
  }, [gameOver]);

  const restart = useCallback(() => startNewGame(mode), [startNewGame, mode]);
  const goHome = useCallback(() => navigation.navigate('Home'), [navigation]);

  // Android hardware back: pause during play, resume when already paused.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (useGameStore.getState().phase === 'paused') resumeGame();
      else pauseGame();
      return true;
    });
    return () => sub.remove();
  }, [pauseGame, resumeGame]);

  return (
    <GameBackground>
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom, paddingHorizontal: layout.margin }]}>
        <View style={[styles.headerSlot, { height: layout.headerHeight }]}>
          <GameHUD score={score} best={best} combo={combo} gain={gain} moveKey={moveCount} onPause={pauseGame} />
        </View>
        <View style={styles.playArea}>
          <GameInteractionLayer
            board={board}
            tray={tray}
            layout={layout}
            enabled={ready}
            place={placeBlock}
            screenOffset={{ x: layout.margin, y: insets.top + layout.headerHeight }}
            lowEffects={lowEffects}
          />
        </View>
      </View>
      {paused && <PauseOverlay onResume={resumeGame} onHome={goHome} />}
      {showGameOver && <GameOverOverlay score={score} best={best} onRestart={restart} onHome={goHome} />}
    </GameBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerSlot: { justifyContent: 'center' },
  playArea: { flex: 1, justifyContent: 'center' },
});
