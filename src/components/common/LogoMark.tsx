import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { APP_NAME, APP_WORDMARK } from '../../constants';
import { cabinetStyles } from '../../theme/cabinetStyles';
import { colors, radii, springs } from '../../theme';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { Extruded3DText } from '../game/Extruded3DText';

const TILES = [colors.block.blue, colors.block.orange, colors.block.green, colors.block.purple] as const;
const blockEntrance = FadeInDown.delay(235).duration(290);
const patchEntrance = FadeInUp.delay(305).duration(310);

function Tile({ color, index, size, animate }: { color: string; index: number; size: number; animate: boolean }) {
  const progress = useSharedValue(animate ? 0 : 1);
  const x = index % 2 === 0 ? -32 : 32;
  const y = index < 2 ? -28 : 28;
  useEffect(() => {
    progress.value = animate ? withDelay(index * 65, withSpring(1, springs.bounce)) : 1;
    return () => cancelAnimation(progress);
  }, [animate, index, progress]);
  const style = useAnimatedStyle(() => {
    const remaining = 1 - progress.value;
    return {
      opacity: Math.min(1, Math.max(0, progress.value * 1.65)),
      transform: [
        { perspective: 480 }, { translateX: x * remaining }, { translateY: y * remaining },
        { rotateY: `${x * remaining}deg` }, { rotateZ: `${y * remaining * 0.4}deg` },
        { scale: 0.65 + 0.35 * progress.value },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        { width: size, height: size, borderRadius: radii.md, backgroundColor: color },
        styles.tile,
        style,
      ]}
    >
      <View style={[styles.shine, { borderRadius: radii.sm }]} />
      <View style={styles.bevel} />
    </Animated.View>
  );
}

/** Four tiles assemble inside a beveled frame before the wordmark appears. */
export function LogoMark() {
  const motion = useMotionEnabled();
  const sweep = useSharedValue(0);
  useEffect(() => {
    sweep.value = 0;
    if (motion) sweep.value = withDelay(335, withTiming(1, { duration: 430 }));
    return () => cancelAnimation(sweep);
  }, [motion, sweep]);
  const sheen = useAnimatedStyle(() => ({
    opacity: Math.sin(sweep.value * Math.PI) * 0.28,
    transform: [{ translateX: -65 + sweep.value * 235 }, { rotateZ: '23deg' }],
  }));

  return (
    <View style={styles.wrap} accessible accessibilityRole="header" accessibilityLabel={APP_NAME}>
      <View style={[cabinetStyles.panel, styles.frame]}>
        <View style={styles.grid}>
          {TILES.map((color, index) => (
            <Tile key={color} color={color} index={index} size={54} animate={motion} />
          ))}
        </View>
        {motion && <View style={styles.sheenClip} pointerEvents="none">
          <Animated.View style={[styles.sheen, sheen]} />
        </View>}
      </View>
      <View style={styles.wordmark}>
        <Animated.View entering={motion ? blockEntrance : undefined}>
          <Extruded3DText text={APP_WORDMARK[0]} fontSize={50} face={colors.textPrimary} side="#394A78" depth={6} />
        </Animated.View>
        <Animated.View entering={motion ? patchEntrance : undefined}>
          <Extruded3DText text={APP_WORDMARK[1]} fontSize={46} face={colors.accent} side="#99512A" depth={6} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  frame: { padding: 12, borderRadius: 28, borderBottomWidth: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', width: 114, gap: 6 },
  wordmark: { alignItems: 'center', marginTop: 22 },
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
  bevel: { position: 'absolute', top: 19, bottom: 4, right: 4, width: 3, borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.13)' },
  sheenClip: { ...StyleSheet.absoluteFill, overflow: 'hidden', borderRadius: 27 },
  sheen: { position: 'absolute', top: -40, bottom: -40, width: 29, backgroundColor: '#FFFFFF' },
});
