import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { BoardCanvas } from '../../game/rendering/BoardCanvas';
import { computeGameLayout } from '../../game/layout/boardLayout';
import { boardFromRows } from '../../game/engine';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { cabinet } from '../../theme/colors';
import { useIsFocused } from '@react-navigation/native';

/** A fixed, decorative position. No moves are played on it. */
const HERO_BOARD = boardFromRows([
  '..2.....',
  '.4..1...',
  '...3....',
  '6....7..',
  '1.5.....',
  '0123456.',
  '1234560.',
  '2345671.',
]);

const SPARKLES = [
  { x: 0.06, y: 0.2, r: 3, phase: 0 },
  { x: 0.92, y: 0.16, r: 2.5, phase: 0.3 },
  { x: 0.97, y: 0.6, r: 3.5, phase: 0.55 },
  { x: 0.03, y: 0.7, r: 2.5, phase: 0.8 },
  { x: 0.5, y: 0.02, r: 2, phase: 0.45 },
];

function Sparkle({ x, y, r, phase, size, t }: { x: number; y: number; r: number; phase: number; size: number; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity: 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(2 * Math.PI * (t.value + phase))),
    transform: [{ translateY: -4 * Math.sin(2 * Math.PI * (t.value + phase)) }],
  }));
  return (
    <Animated.View
      style={[styles.sparkle, { left: x * size, top: y * size, width: r * 2, height: r * 2, borderRadius: r }, style]}
    />
  );
}

/** The home board: a static, flat 2D view of the game board with a gentle float and sparkles. */
export const BoardHero = React.memo(function BoardHeroImpl() {
  const motion = useMotionEnabled();
  const focused = useIsFocused();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== box.w || height !== box.h) setBox({ w: width, h: height });
  };
  const size = Math.floor(Math.max(0, Math.min(box.w * 0.82, box.h * 0.92)));
  const layout = useMemo(
    // Unbounded height: the board takes the full width the hero gives it, with the game's own margins.
    () => computeGameLayout({ width: size, height: 10000, insetTop: 0, insetBottom: 0 }),
    [size],
  );

  const t = useSharedValue(0);
  React.useEffect(() => {
    if (!motion || !focused) {
      t.value = 0;
      return;
    }
    t.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(t);
  }, [focused, motion, t]);

  const float = useAnimatedStyle(() => ({
    transform: [{ perspective: 720 }, { rotateX: '17deg' }, { rotateZ: '-9deg' },
      { translateY: -5 * (0.5 + 0.5 * Math.sin(2 * Math.PI * t.value)) }],
  }));

  return (
    <View style={styles.fill} onLayout={onLayout}>
      {size > 0 && (
        <View style={[styles.stage, { width: size, height: size }]}>
          {SPARKLES.map((s, i) => (
            <Sparkle key={i} x={s.x} y={s.y} r={s.r} phase={s.phase} size={size} t={t} />
          ))}
          <Animated.View style={[styles.board, { width: layout.boardSize, height: layout.boardSize, borderRadius: layout.boardRadius }, float]}>
            <BoardCanvas board={HERO_BOARD} layout={layout} motion={false} />
          </Animated.View>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', width: '100%' },
  stage: { alignItems: 'center', justifyContent: 'center' },
  board: { backgroundColor: cabinet.inset, borderColor: cabinet.edge, borderWidth: 1, elevation: 9,
    shadowColor: cabinet.bottomLip, shadowOpacity: 0.8, shadowRadius: 12, shadowOffset: { width: 1, height: 8 } },
  sparkle: { position: 'absolute', backgroundColor: '#FFF2B3' },
});
