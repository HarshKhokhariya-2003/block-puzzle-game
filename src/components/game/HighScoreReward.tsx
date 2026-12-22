import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import LottieView from 'lottie-react-native';
import { useVisualProgress } from '../../hooks/useVisualProgress';
import { colors } from '../../theme';
import { cabinet } from '../../theme/colors';
import { clearRewardTitle } from '../../game/animations/animationManager';
import type { MoveSuccess } from '../../game/types/game.types';

// Gift reward from LottieFiles export: 612x378, 120 frames at 60 fps, so it runs for 2 s.
const giftReward = require('../../assets/lottie/gift-reward.json');
const FRAME_ASPECT = 378 / 612;
const PLAY_MS = 2000;
const STATIC_MS = 1400;

interface Props {
  boardSize: number;
  /** Vertical centre of the board on screen. */
  centerY: number;
  motion: boolean;
  /** Low-effects mode skips the Lottie and keeps the text. */
  lowEffects?: boolean;
  move: MoveSuccess;
}

/**
 * Shown once, on the move that beats the saved best: a gift Lottie plays behind a large
 * "NEW HIGH SCORE" title. Keyed by the move by the caller, so each record plays once.
 */
export function HighScoreReward({ boardSize, centerY, motion, lowEffects = false, move }: Props) {
  const { progress, finished } = useVisualProgress(motion ? PLAY_MS : STATIC_MS, motion);
  const frameWidth = boardSize * 1.1;
  const frameHeight = frameWidth * FRAME_ASPECT;
  const fontSize = Math.min(44, boardSize * 0.12);
  const showLottie = motion && !lowEffects;
  const clear = move.linesCleared > 0;
  const comboTitle = clearRewardTitle(move.combo.after);
  const points = move.points.total.toLocaleString();

  const titleStyle = useAnimatedStyle(() => {
    if (!motion) return { opacity: 1, transform: [{ scale: 1 }, { translateY: 0 }] };
    const t = progress.value;
    return {
      opacity: interpolate(t, [0, 0.04, 0.8, 1], [0, 1, 1, 0]),
      transform: [
        { scale: interpolate(t, [0, 0.12, 0.26, 0.4, 1], [0.35, 1.14, 1, 1, 1]) },
        { translateY: interpolate(t, [0, 0.12, 0.4, 1], [18, -4, 0, 0]) },
      ],
    };
  });

  if (finished) return null;
  return (
    <View pointerEvents="none" accessible accessibilityLiveRegion="polite"
      accessibilityLabel={clear
        ? `New high score. ${comboTitle}. ${move.linesCleared} ${move.linesCleared === 1 ? 'line' : 'lines'} cleared. Plus ${points} points.`
        : 'New high score'}
      style={[styles.layer, { top: centerY - frameHeight / 2, height: frameHeight }]}>
      {showLottie && (
        <LottieView source={giftReward} autoPlay loop={false}
          style={[styles.lottie, { width: frameWidth, height: frameHeight, top: frameHeight * 0.08 }]} />
      )}
      <Animated.View style={[styles.textBox, showLottie && { bottom: frameHeight * 0.25 }, titleStyle]}>
        <Text style={[styles.kicker, { fontSize: fontSize * 0.5 }]}>NEW</Text>
        <Text adjustsFontSizeToFit numberOfLines={1}
          style={[styles.title, { fontSize, lineHeight: fontSize * 1.1 }]}>HIGH SCORE</Text>
        {clear && (
          <Text style={styles.clearReward}>
            {comboTitle}{move.linesCleared > 1 ? ` · ${move.linesCleared} LINES` : ''}{` · +${points}`}
          </Text>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, right: 0, zIndex: 3 },
  lottie: { position: 'absolute', alignSelf: 'center' },
  textBox: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  kicker: {
    color: '#FFF2B3', fontWeight: '900', letterSpacing: 4, includeFontPadding: false,
    textShadowColor: '#57272C', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6,
  },
  title: {
    color: cabinet.scoreGold, fontWeight: '900', letterSpacing: 1.5, includeFontPadding: false,
    textShadowColor: '#071737', textShadowOffset: { width: 1, height: 4 }, textShadowRadius: 9,
  },
  clearReward: {
    marginTop: 7, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10,
    backgroundColor: colors.boardBg, color: '#FFF2B3', fontSize: 12, fontWeight: '900',
    fontVariant: ['tabular-nums'], textAlign: 'center',
  },
});
