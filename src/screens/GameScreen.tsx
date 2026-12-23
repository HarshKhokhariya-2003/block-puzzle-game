import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GameBackground } from '../components/game/GameBackground';
import { GameHUD } from '../components/game/GameHUD';
import {
  GameplayBanner, GAMEPLAY_BANNER_BOTTOM_GAP, GAMEPLAY_BANNER_HEIGHT,
  GAMEPLAY_BANNER_TRAY_GAP, GAMEPLAY_BANNER_WIDTH,
} from '../components/game/GameplayBanner';
import { PauseOverlay } from '../components/modals/PauseOverlay';
import { GameInteractionLayer } from '../components/game/GameInteractionLayer';
import { GameOverOverlay } from '../components/modals/GameOverOverlay';
import { computeGameLayout } from '../game/layout/boardLayout';
import { useGameFeedback } from '../hooks/useGameFeedback';
import { resultsDelay } from '../game/animations/animationManager';
import { useMotionEnabled } from '../hooks/useMotionEnabled';
import { useSecondChanceAd } from '../hooks/useSecondChanceAd';
import { useReplayInterstitial } from '../hooks/useReplayInterstitial';
import { useGameStore } from '../store/gameStore';
import { useSettingsStore } from '../store/settingsStore';
import { dailySeed, localDateKey } from '../game/daily';
import { FirstGameTutorial } from './FirstGameTutorial';

type Props = NativeStackScreenProps<RootStackParamList, 'Game'>;

function elapsedTimeNow() {
  const runtime = globalThis as typeof globalThis & { performance?: { now(): number } };
  return Math.floor(runtime.performance?.now() ?? Date.now());
}

export function GameScreen(props: Props) {
  const mode = props.route.params?.mode ?? 'classic';
  const newClassic = mode === 'classic' && !props.route.params?.resume;
  const finished = useSettingsStore(s => s.tutorialFinished);
  const setSetting = useSettingsStore(s => s.setSetting);
  const [screen, setScreen] = useState<'pending' | 'tutorial' | 'game'>(newClassic ? 'pending' : 'game');
  const [hydrated, setHydrated] = useState(useSettingsStore.persist.hasHydrated);
  useEffect(() => {
    const unsubscribe = useSettingsStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useSettingsStore.persist.hasHydrated());
    return unsubscribe;
  }, []);
  useEffect(() => {
    if (screen === 'pending' && hydrated) setScreen(finished ? 'game' : 'tutorial');
    if (screen === 'tutorial' && !finished) setSetting('tutorialFinished', true);
  }, [finished, hydrated, screen, setSetting]);
  if (screen === 'pending') return <GameBackground />;
  if (screen === 'tutorial') {
    return <FirstGameTutorial onFinish={() => setScreen('game')} />;
  }
  return <ActiveGameScreen {...props} />;
}

function ActiveGameScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const mode = route.params?.mode ?? 'classic';
  const secondChance = useSecondChanceAd(mode === 'classic');
  const interstitial = useReplayInterstitial(mode === 'classic');
  const timed = mode === 'timed';
  // The grid size follows the active game: 8 for classic, 9..20 for a custom game.
  const gridCells = useGameStore(s => s.board.length);
  const layout = useMemo(
    () => computeGameLayout({ width, height, insetTop: insets.top, insetBottom: insets.bottom, gridCells, timed }),
    [width, height, insets.top, insets.bottom, gridCells, timed],
  );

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
  const rewardPending = useGameStore(s => s.savedGame?.state.phase === 'gameOver');
  const lines = useGameStore(s => s.linesCleared);
  const maxCombo = useGameStore(s => s.maxCombo);
  const newBest = useGameStore(s => s.newBest);
  const placeBlock = useGameStore(s => s.placeBlock);
  const timeUp = useGameStore(s => s.timeLeftMs === 0);
  const timedStart = useGameStore(s => s.mode === 'timed' ? s.startedAt : null);
  const tickTimed = useGameStore(s => s.tickTimed);
  const advanceTimer = useRef<(() => void) | null>(null);
  const pauseRun = useCallback(() => {
    advanceTimer.current?.();
    pauseGame();
  }, [pauseGame]);
  const commitMove = useCallback((slot: number, row: number, col: number) => {
    advanceTimer.current?.();
    return placeBlock(slot, row, col, secondChance.canOffer);
  }, [placeBlock, secondChance.canOffer]);
  const lowEffects = useSettingsStore(s => s.lowEffects);
  const focused = useIsFocused();
  const motion = useMotionEnabled();
  const trayBottom = insets.top + layout.headerHeight + layout.gap
    + layout.boardSize + Math.round(layout.gap * 0.35) + layout.trayHeight;
  const bannerBottom = insets.bottom + GAMEPLAY_BANNER_BOTTOM_GAP;
  const showGameplayBanner = focused && ready
    && width - insets.left - insets.right >= GAMEPLAY_BANNER_WIDTH
    && height - bannerBottom - GAMEPLAY_BANNER_HEIGHT - trayBottom >= GAMEPLAY_BANNER_TRAY_GAP;

  const resume = route.params?.resume ?? false;
  const daily = mode === 'daily';
  const boardSize = route.params?.boardSize;
  const difficulty = route.params?.difficulty ?? null;
  useEffect(() => {
    resumedAtMove.current = 0;
    // The daily challenge uses the same seed for everyone on the same local date.
    const seed = mode === 'daily' ? dailySeed(localDateKey()) : undefined;
    if (resume) {
      if (continueSavedGame()) resumedAtMove.current = useGameStore.getState().moveCount;
      else navigation.popTo('Home');
    } else if (!startNewGame(mode, seed, { boardSize, difficulty })) navigation.popTo('Home');
  }, [boardSize, continueSavedGame, difficulty, mode, navigation, resume, startNewGame]);

  useGameFeedback(focused);

  // Measure actual foreground time, including delayed ticks. Pausing flushes the last partial tick.
  useEffect(() => {
    if (!timed || timedStart === null || !ready || !focused) return undefined;
    let last = elapsedTimeNow();
    const advance = () => {
      const now = elapsedTimeNow();
      const delta = now - last;
      last = now;
      tickTimed(delta);
    };
    advanceTimer.current = advance;
    const id = setInterval(advance, 250);
    return () => {
      clearInterval(id);
      advanceTimer.current = null;
    };
  }, [focused, ready, timed, timedStart, tickTimed]);

  // Leaving the app pauses a timed run, so time spent away does not count against the player.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') return;
      if (useGameStore.getState().timeLeftMs !== null) pauseRun();
      else saveProgress();
    });
    return () => subscription.remove();
  }, [pauseRun, saveProgress]);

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
  const replay = () => {
    if (mode === 'classic' && !useGameStore.getState().secondChanceUsed) interstitial.replay(restart);
    else restart();
  };
  // Settings pauses the run first, so the clock and moves stop while the menu is open.
  const openSettings = useCallback(() => {
    pauseRun();
    navigation.navigate('Settings');
  }, [navigation, pauseRun]);
  const goHome = useCallback(() => {
    useGameStore.getState().finalizeGameOver();
    saveProgress();
    navigation.popTo('Home');
  }, [navigation, saveProgress]);

  // Android hardware back: pause during play, resume when already paused.
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (secondChance.showing || interstitial.showing) return true;
      const phase = useGameStore.getState().phase;
      if (phase === 'gameOver') goHome();
      else if (phase === 'paused') resumeGame();
      else pauseRun();
      return true;
    });
    return () => sub.remove();
  }, [goHome, interstitial.showing, pauseRun, resumeGame, secondChance.showing]));

  return (
    <GameBackground ambient={focused && ready && !lowEffects}>
      <View importantForAccessibility={paused || showGameOver ? 'no-hide-descendants' : 'auto'} style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom, paddingHorizontal: layout.margin }]}>
        <View style={[styles.headerSlot, { height: layout.headerHeight }]}>
          <GameHUD score={score} best={best} combo={combo} gain={gain} moveKey={moveCount} animateScore={lastMove !== null} timed={timed}
            onSettings={openSettings}
            recordMove={recordMove != null && recordMove > resumedAtMove.current ? recordMove : null} onPause={pauseRun} />
        </View>
        <View style={styles.playArea}>
          <GameInteractionLayer
            board={board}
            tray={tray}
            layout={layout}
            enabled={ready}
            place={commitMove}
            lastMove={lastMove}
            lastClear={lastClear}
            recordMove={recordMove != null && recordMove > resumedAtMove.current ? recordMove : null}
            screenOffset={{ x: layout.margin, y: insets.top + layout.headerHeight }}
            lowEffects={lowEffects}
          />
        </View>
      </View>
      {showGameplayBanner && <GameplayBanner bottom={bannerBottom} />}
      {paused && <PauseOverlay onResume={resumeGame} onRestart={restart} onHome={goHome} canRestart={!daily} />}
      {gameOver && showGameOver && (
        <GameOverOverlay
          title={timeUp ? 'Time\u2019s up' : daily ? 'Daily complete' : 'Game over'}
          note={daily ? 'Come back tomorrow for a new challenge.' : undefined}
          canRestart={!daily}
          onSecondChance={rewardPending && secondChance.canOffer && !interstitial.showing ? secondChance.show : undefined}
          adShowing={secondChance.showing || interstitial.showing}
          score={score} best={best} lines={lines} combo={maxCombo} newBest={newBest} onRestart={replay} onHome={goHome}
        />
      )}
    </GameBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerSlot: { justifyContent: 'center' },
  playArea: { flex: 1, justifyContent: 'center' },
});
