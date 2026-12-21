import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { colors, typography } from '../../theme';

/**
 * Current score plus the last move's gain ("+12"). The gain re-mounts on every move (keyed by
 * moveKey) so a Reanimated entering animation plays; with reduced motion it just appears.
 * Phase 5 will replace the number with a counting animation.
 */
interface Props {
  score: number;
  /** Points earned by the last move; 0 hides the "+N" line. */
  gain?: number;
  /** Changes on every move so the "+N" line re-animates even for equal gains. */
  moveKey?: number;
}

export const ScoreDisplay = React.memo(function ScoreDisplayImpl({ score, gain = 0, moveKey = 0 }: Props) {
  const motion = useMotionEnabled();
  return (
    <View style={styles.wrap}>
      <Text style={styles.score} accessibilityLabel={`Score ${score}`}>
        {score.toLocaleString()}
      </Text>
      <View style={styles.gainSlot}>
        {gain > 0 && (
          <Animated.Text key={moveKey} entering={motion ? FadeInUp.duration(220) : undefined} style={styles.gain}>
            +{gain}
          </Animated.Text>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  score: { color: colors.textPrimary, fontSize: typography.size.score, fontWeight: '900', lineHeight: 50 },
  gainSlot: { height: 18, justifyContent: 'center' },
  gain: { color: colors.success, fontSize: typography.size.sm, fontWeight: '900' },
});
