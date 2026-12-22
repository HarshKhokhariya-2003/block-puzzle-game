import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { MoveSuccess } from '../game/types/game.types';
import { playEffect, setMusicEnabled, stopEffects, type GameCue } from '../services/audio';
import { playHaptic } from '../services/haptics';
import { useGameStore } from '../store/gameStore';
import { useSettingsStore } from '../store/settingsStore';

function cueForDrop(result: MoveSuccess | 'invalid'): GameCue {
  if (result === 'invalid') return 'invalid';
  if (result.gameOver) return 'gameOver';
  if (useGameStore.getState().recordMove === result.state.moveCount) return 'record';
  if (result.linesCleared > 1 || result.combo.after > 1) return 'combo';
  if (result.linesCleared) return 'clear';
  return 'place';
}

export function playDropFeedback(result: MoveSuccess | 'invalid'): void {
  if (AppState.currentState !== 'active' || !useSettingsStore.persist.hasHydrated()) return;
  const { sound, haptics } = useSettingsStore.getState();
  const cue = cueForDrop(result);
  if (sound) playEffect(cue);
  if (haptics) playHaptic(cue);
}

export function useGameFeedback(focused: boolean): void {
  useEffect(() => {
    if (!focused) return;

    const sync = () => {
      const { sound, music } = useSettingsStore.getState();
      const active = AppState.currentState === 'active';
      const phase = useGameStore.getState().phase;
      setMusicEnabled(active && useSettingsStore.persist.hasHydrated() && music && phase === 'ready');
      if (!active || !sound || phase === 'paused') stopEffects();
    };
    const unsubscribeGame = useGameStore.subscribe((state, previous) => {
      if (state.phase !== previous.phase) sync();
    });
    const unsubscribeSettings = useSettingsStore.subscribe((state, previous) => {
      if (state.sound !== previous.sound || state.music !== previous.music) sync();
    });
    const unsubscribeHydration = useSettingsStore.persist.onFinishHydration(sync);
    const appState = AppState.addEventListener('change', sync);
    sync();

    return () => {
      appState.remove();
      unsubscribeGame();
      unsubscribeSettings();
      unsubscribeHydration();
      setMusicEnabled(false);
      stopEffects();
    };
  }, [focused]);
}
