import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { APP_NAME, APP_WORDMARK } from '../../constants';
import { colors, radii, springs, typography } from '../../theme';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';

const TILES = [colors.block.blue, colors.block.orange, colors.block.green, colors.block.purple] as const;

function Tile({ color, index, size, animate }: { color: string; index: number; size: number; animate: boolean }) {
  const s = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    if (animate) s.value = withDelay(index * 90, withSpring(1, springs.bounce));
  }, [animate, index, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }], opacity: s.value }));
  return (
    <Animated.View
      style={[
        { width: size, height: size, borderRadius: radii.md, backgroundColor: color },
        styles.tile,
        style,
      ]}
    >
      <View style={[styles.shine, { borderRadius: radii.sm }]} />
    </Animated.View>
  );
}

/** Original logo: a 2x2 cluster of soft-3D blocks above the wordmark. */
export function LogoMark({ tileSize = 56, showWordmark = true }: { tileSize?: number; showWordmark?: boolean }) {
  const motion = useMotionEnabled();
  return (
    <View style={styles.wrap}>
      <View style={[styles.grid, { width: tileSize * 2 + 8 }]}>
        {TILES.map((c, i) => (
          <Tile key={c} color={c} index={i} size={tileSize} animate={motion} />
        ))}
      </View>
      {showWordmark && (
        <View style={styles.wrap} accessible accessibilityRole="header" accessibilityLabel={APP_NAME}>
          <Text style={styles.word}>{APP_WORDMARK[0]}</Text>
          <Text style={[styles.word, styles.word2]}>{APP_WORDMARK[1]}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  tile: {
    borderBottomWidth: 5,
    borderBottomColor: 'rgba(0,0,0,0.28)',
    borderTopWidth: 2,
    borderTopColor: '#FFFFFF66',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
    padding: 5,
  },
  shine: { height: '32%', width: '100%', backgroundColor: 'rgba(255,255,255,0.28)' },
  word: { fontSize: typography.size.logo, fontWeight: '900', color: colors.textPrimary, letterSpacing: 4, lineHeight: 54 },
  word2: { color: colors.accent },
});
