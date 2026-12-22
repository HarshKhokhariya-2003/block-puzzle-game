import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { celebrationFor, clearRewardTitle, visualTiming } from '../../game/animations/animationManager';
import { useVisualProgress } from '../../hooks/useVisualProgress';
import { hudColors } from '../../theme/colors';

const popupHeight = 112;

export function LineClearReward({ lines, points, motion, combo, centerY, boardSize, lowEffects = false }: {
  lines: number;
  points: number;
  combo: number;
  motion: boolean;
  centerY: number;
  boardSize: number;
  lowEffects?: boolean;
}) {
  const tier = celebrationFor(combo);
  const title = clearRewardTitle(combo);
  const { progress, finished } = useVisualProgress(lines > 1 ? 1250 : visualTiming.reward, motion);
  const showAccent = motion && !lowEffects && (lines > 1 || combo >= 3);
  const fontSize = Math.min(52, boardSize * (showAccent ? 0.134 : 0.118));
  const titleSize = { fontSize, lineHeight: fontSize * 1.13 };
  const linesText = lines === 1 ? '1 LINE' : `${lines} LINES`;

  const enter = useAnimatedStyle(() => {
    if (!motion) return { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }, { rotate: '0deg' }] };
    const t = progress.value;
    return {
      opacity: interpolate(t, [0, 0.06, 0.18, 0.76, 1], [0, 0, 1, 1, 0]),
      transform: [
        { translateY: interpolate(t, [0, 0.06, 0.25, 0.48, 0.79, 1], [14, 14, -4, 0, -4, -22]) },
        { scale: interpolate(t, [0, 0.06, 0.23, 0.4, 1], [0.72, 0.72, 1.08 + tier.intensity * 0.007, 1, 1]) },
        { rotate: `${interpolate(t, [0, 0.19, 0.4, 1], [-4, 1.5, 0, 0])}deg` },
      ],
    };
  });
  const scoreEnter = useAnimatedStyle(() => ({
    opacity: motion ? interpolate(progress.value, [0, 0.13, 0.33, 1], [0, 0, 1, 1]) : 1,
    transform: [
      { translateY: motion ? interpolate(progress.value, [0, 0.31, 1], [13, 0, -11]) : 0 },
      { scale: motion ? interpolate(progress.value, [0, 0.28, 0.46, 1], [0.68, 1.18, 1, 1]) : 1 },
    ],
  }));
  const accent = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.11, 0.22, 0.62, 1], [0, 0, 0.8, 0, 0]),
    transform: [{ scaleX: interpolate(progress.value, [0, 0.11, 0.6, 1], [0.26, 0.26, 1.2, 1.2]) }],
  }));

  if (finished) return null;
  return (
    <View pointerEvents="none" style={[styles.layer, { top: centerY - popupHeight / 2 }]}>
      <Animated.View accessibilityLiveRegion="polite" accessible style={[styles.reward, enter]}
        accessibilityLabel={`${title}. ${lines} ${lines === 1 ? 'line' : 'lines'} cleared. Plus ${points} points.`}>
        <View style={styles.titleRow}>
          {showAccent && (
            <Animated.View style={[styles.accent, accent]}>
              <View style={[styles.trail, { backgroundColor: tier.color }]} />
              <View style={[styles.trail, { backgroundColor: tier.color }]} />
            </Animated.View>
          )}
          <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.title, titleSize, { color: tier.color }]}>COMBO</Text>
          {combo > 1 && <Text style={[styles.title, titleSize, styles.count]}>{combo}</Text>}
        </View>
        <Animated.View style={[styles.detail, scoreEnter]}>
          <Text style={styles.points}>+{points.toLocaleString()}</Text>
          <View style={styles.separator} />
          <Text style={styles.lines}>{linesText}</Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute', left: 0, right: 0, height: popupHeight,
    alignItems: 'center', justifyContent: 'center', zIndex: 2,
  },
  reward: { alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  title: {
    fontWeight: '900', letterSpacing: 2, includeFontPadding: false,
    textShadowColor: '#071737', textShadowOffset: { width: 1, height: 4 }, textShadowRadius: 9,
  },
  count: { color: '#FFD782', fontVariant: ['tabular-nums'] },
  detail: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4,
    paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, backgroundColor: hudColors.well },
  points: { color: hudColors.gold, fontSize: 18, fontWeight: '900', fontVariant: ['tabular-nums'] },
  separator: { width: 1, height: 10, backgroundColor: hudColors.edge },
  lines: { color: '#BAC7E3', fontSize: 10, fontWeight: '800', letterSpacing: 1.05 },
  accent: {
    position: 'absolute', left: -20, right: -20, flexDirection: 'row', justifyContent: 'space-between',
  },
  trail: { width: 18, height: 2, borderRadius: 1 },
});
