import React, { useEffect, useRef } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedProps, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { colors, radii, spacing, typography } from '../../theme';
import { useVisualProgress } from '../../hooks/useVisualProgress';
import { cabinet, hudColors } from '../../theme/colors';

const AnimatedScoreInput = Animated.createAnimatedComponent(TextInput);

interface Props {
  score: number;
  gain?: number;
  moveKey?: number;
  animateScore?: boolean;
}

function ScoreGain({ value, motion }: { value: number; motion: boolean }) {
  const { progress, finished } = useVisualProgress(620, motion);
  const style = useAnimatedStyle(() => motion ? {
    opacity: interpolate(progress.value, [0, 0.16, 0.66, 1], [0, 1, 1, 0]),
    transform: [{ translateY: interpolate(progress.value, [0, 1], [4, -8]) }],
  } : { opacity: 1 });
  return finished ? null : <Animated.Text style={[styles.gain, style]}>+{value.toLocaleString()}</Animated.Text>;
}

/** Updates the score's native text on the animation thread without rendering React every frame. */
export const ScoreDisplay = React.memo(function ScoreDisplayImpl({ score, gain = 0, moveKey = 0, animateScore = true }: Props) {
  const motion = useMotionEnabled();
  const previous = useRef(score);
  const displayed = useSharedValue(score);
  const scale = useSharedValue(1);
  const pulse = useAnimatedStyle(() => ({
    transform: [
      { perspective: 460 },
      { rotateX: `${interpolate(scale.value, [0.99, 1, 1.11], [5, 0, -15])}deg` },
      { scale: scale.value },
    ],
  }));
  const finalVisibility = useAnimatedStyle(() => ({
    opacity: motion && animateScore && displayed.value < score ? 0 : 1,
  }));
  const countVisibility = useAnimatedStyle(() => ({
    opacity: motion && animateScore && displayed.value < score ? 1 : 0,
  }));

  useEffect(() => {
    const increase = score - previous.current;
    previous.current = score;
    displayed.value = motion && animateScore && increase > 0
      ? withTiming(score, { duration: Math.min(480, 210 + increase * 2), easing: Easing.out(Easing.cubic) })
      : score;
    scale.value = motion && animateScore && increase > 0
      ? withSequence(withTiming(1.11, { duration: 95 }), withTiming(0.99, { duration: 105 }), withTiming(1, { duration: 105 }))
      : 1;
  }, [animateScore, displayed, motion, scale, score]);

  const animatedProps = useAnimatedProps<TextInputProps & { text: string }>(() => {
    const text = String(Math.round(displayed.value)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return { text };
  });
  const digits = String(score).length;

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.number, pulse]} accessible accessibilityLabel={`Score ${score}`}>
        <View pointerEvents="none" style={styles.scoreRim} />
        <Animated.Text importantForAccessibility="no"
          style={[styles.score, styles.finalScore, digits > 6 && styles.compact, finalVisibility]}>
          {score.toLocaleString()}
        </Animated.Text>
        <AnimatedScoreInput
          accessible={false}
          importantForAccessibility="no"
          editable={false}
          caretHidden
          underlineColorAndroid="transparent"
          animatedProps={animatedProps}
          pointerEvents="none"
          style={[styles.score, styles.countingScore, digits > 6 && styles.compact, countVisibility]}
        />
      </Animated.View>
      <View style={styles.gainSlot}>
        {gain > 0 && (
          <ScoreGain key={moveKey} motion={motion} value={gain} />
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch', alignItems: 'center' },
  number: {
    width: '100%', maxWidth: 176, alignSelf: 'center',
  },
  scoreRim: { position: 'absolute', bottom: 1, left: '23%', right: '23%', height: 2,
    borderRadius: 1, backgroundColor: hudColors.edge },
  score: {
    padding: 0, margin: 0, height: 48, color: colors.textPrimary, textAlign: 'center',
    fontSize: typography.size.score, fontWeight: '900', fontVariant: ['tabular-nums'], includeFontPadding: false,
    textShadowColor: cabinet.edge, textShadowOffset: { width: 1, height: 4 }, textShadowRadius: 2,
  },
  compact: { fontSize: typography.size.xl },
  finalScore: { lineHeight: 48 },
  countingScore: { position: 'absolute', left: 0, right: 0, top: 0 },
  gainSlot: { height: 16, justifyContent: 'center' },
  gain: {
    color: colors.success, fontSize: typography.size.xs, fontWeight: '900', fontVariant: ['tabular-nums'],
    paddingHorizontal: spacing.sm, borderRadius: radii.pill, backgroundColor: 'rgba(61,220,132,0.12)',
  },
});
