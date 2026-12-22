import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GameBackground } from '../components/game/GameBackground';
import { GameHUD } from '../components/game/GameHUD';
import { PauseOverlay } from '../components/modals/PauseOverlay';
import { GameInteractionLayer } from '../components/game/GameInteractionLayer';
import { GameOverOverlay } from '../components/modals/GameOverOverlay';
import { computeGameLayout } from '../game/layout/boardLayout';
import { useGameFeedback } from '../hooks/useGameFeedback';
import { resultsDelay } from '../game/animations/animationManager';
import { useMotionEnabled } from '../hooks/useMotionEnabled';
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
  const continueSavedGame = useGameStore(s => s.continueSavedGame);
  const resetGame = useGameStore(s => s.resetGame);
  const saveProgress = useGameStore(s => s.saveProgress);
  const resumedAtMove = useRef(0);
  const pauseGame = useGameStore(s => s.pauseGame);
  const resumeGame = useGameStore(s => s.resumeGame);
  const board = useGameStore(s => s.board);
  const tray = useGameStore(s => s.tray);
  const score = useGameStore(s => s.score);
  const best = useGameStore(s => s.bestScore);
  const combo = useGameStore(s => s.combo);
  const moveCount = useGameStore(s => s.moveCount);
  const recordMove = useGameStore(s => s.recordMove);
  const lastMove = useGameStore(s => s.lastMove);
  const lastClear = useGameStore(s => s.lastClear);
  const gain = lastMove && lastMove.linesCleared === 0 ? lastMove.points.total : 0;
  const paused = useGameStore(s => s.phase === 'paused');
  const ready = useGameStore(s => s.phase === 'ready');
  const gameOver = useGameStore(s => s.phase === 'gameOver');
  const lines = useGameStore(s => s.linesCleared);
  const maxCombo = useGameStore(s => s.maxCombo);
  const newBest = useGameStore(s => s.newBest);
  const placeBlock = useGameStore(s => s.placeBlock);
  const lowEffects = useSettingsStore(s => s.lowEffects);
  const focused = useIsFocused();
  const motion = useMotionEnabled();

  const resume = route.params?.resume ?? false;
  useEffect(() => {
    resumedAtMove.current = 0;
    if (!resume) startNewGame(mode);
    else if (continueSavedGame()) resumedAtMove.current = useGameStore.getState().moveCount;
    else navigation.popTo('Home');
  }, [continueSavedGame, mode, navigation, resume, startNewGame]);

  useGameFeedback(focused);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') saveProgress();
    });
    return () => subscription.remove();
  }, [saveProgress]);

  // Show the game-over card shortly after the last piece lands so the final move stays visible.
  const [showGameOver, setShowGameOver] = useState(false);
  useEffect(() => {
    if (!gameOver) {
      setShowGameOver(false);
      return undefined;
    }
    const t = setTimeout(() => setShowGameOver(true), resultsDelay(lastMove, motion, lowEffects));
    return () => clearTimeout(t);
  }, [gameOver, lastMove, lowEffects, motion]);

  const restart = useCallback(() => {
    resumedAtMove.current = 0;
    resetGame();
  }, [resetGame]);
  const goHome = useCallback(() => {
    saveProgress();
    navigation.popTo('Home');
  }, [navigation, saveProgress]);

  // Android hardware back: pause during play, resume when already paused.
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const phase = useGameStore.getState().phase;
      if (phase === 'gameOver') goHome();
      else if (phase === 'paused') resumeGame();
      else pauseGame();
      return true;
    });
    return () => sub.remove();
  }, [goHome, pauseGame, resumeGame]));

  return (
    <GameBackground ambient={focused && ready && !lowEffects}>
      <View importantForAccessibility={paused || showGameOver ? 'no-hide-descendants' : 'auto'} style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom, paddingHorizontal: layout.margin }]}>
        <View style={[styles.headerSlot, { height: layout.headerHeight }]}>
          <GameHUD score={score} best={best} combo={combo} gain={gain} moveKey={moveCount} animateScore={lastMove !== null}
            recordMove={recordMove != null && recordMove > resumedAtMove.current ? recordMove : null} onPause={pauseGame} />
        </View>
        <View style={styles.playArea}>
          <GameInteractionLayer
            board={board}
            tray={tray}
            layout={layout}
            enabled={ready}
            place={placeBlock}
            lastMove={lastMove}
            lastClear={lastClear}
            recordMove={recordMove != null && recordMove > resumedAtMove.current ? recordMove : null}
            screenOffset={{ x: layout.margin, y: insets.top + layout.headerHeight }}
            lowEffects={lowEffects}
          />
        </View>
      </View>
      {paused && <PauseOverlay onResume={resumeGame} onRestart={restart} onHome={goHome} />}
      {showGameOver && <GameOverOverlay score={score} best={best} lines={lines} combo={maxCombo} newBest={newBest} onRestart={restart} onHome={goHome} />}
    </GameBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerSlot: { justifyContent: 'center' },
  playArea: { flex: 1, justifyContent: 'center' },
});
