import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { MAX_BOARD_SIZE, MIN_BOARD_SIZE } from '../../game/engine/config';
import { colors, radii, spacing, typography } from '../../theme';
import { cabinet } from '../../theme/colors';

interface Props {
  value: number;
  onChange: (size: number) => void;
}

const TRACK_HEIGHT = 8;
const THUMB = 26;

/** Snaps a horizontal position in [0, width] to a supported grid size. */
export function sizeFromPosition(x: number, width: number): number {
  if (width <= 0) return MIN_BOARD_SIZE;
  const fraction = Math.max(0, Math.min(1, x / width));
  return MIN_BOARD_SIZE + Math.round(fraction * (MAX_BOARD_SIZE - MIN_BOARD_SIZE));
}

/** Integer slider with a tap-and-drag track and +/- buttons. */
export function GridSizePicker({ value, onChange }: Props) {
  const [width, setWidth] = useState(0);
  // The pan handlers are created once; they read the latest width through a ref.
  const widthRef = useRef(0);
  widthRef.current = width;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  // Where the finger went down, relative to the track; drags add the finger's movement to it.
  const startX = useRef(0);

  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: e => {
      startX.current = e.nativeEvent.locationX;
      onChangeRef.current(sizeFromPosition(startX.current, widthRef.current));
    },
    onPanResponderMove: (_e, g) => {
      onChangeRef.current(sizeFromPosition(startX.current + g.dx, widthRef.current));
    },
  }), []);

  const fraction = (value - MIN_BOARD_SIZE) / (MAX_BOARD_SIZE - MIN_BOARD_SIZE);
  const thumbLeft = Math.max(0, Math.min(width, fraction * width)) - THUMB / 2;
  const step = (delta: number) => onChange(Math.max(MIN_BOARD_SIZE, Math.min(MAX_BOARD_SIZE, value + delta)));

  return (
    <View style={styles.wrap}>
      <Text accessibilityRole="header" style={styles.label}>GRID SIZE</Text>
      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Smaller grid"
          disabled={value <= MIN_BOARD_SIZE}
          onPress={() => step(-1)}
          style={({ pressed }) => [styles.stepButton, pressed && styles.pressed, value <= MIN_BOARD_SIZE && styles.disabled]}
        >
          <Text style={styles.stepText}>−</Text>
        </Pressable>
        <View
          style={styles.track}
          onLayout={e => setWidth(e.nativeEvent.layout.width)}
          accessibilityRole="adjustable"
          accessibilityLabel="Grid size slider"
          accessibilityValue={{ min: MIN_BOARD_SIZE, max: MAX_BOARD_SIZE, now: value }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={e => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
          {...responder.panHandlers}
        >
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <View style={styles.rail} />
            <View style={[styles.fill, { width: Math.max(0, fraction * width) }]} />
            {Array.from({ length: MAX_BOARD_SIZE - MIN_BOARD_SIZE + 1 }, (_, i) => (
              <View
                key={i}
                style={[styles.tick, { left: ((i / (MAX_BOARD_SIZE - MIN_BOARD_SIZE)) * width) - 1.5 }]}
              />
            ))}
            <View style={[styles.thumb, { left: thumbLeft }]} />
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Larger grid"
          disabled={value >= MAX_BOARD_SIZE}
          onPress={() => step(1)}
          style={({ pressed }) => [styles.stepButton, pressed && styles.pressed, value >= MAX_BOARD_SIZE && styles.disabled]}
        >
          <Text style={styles.stepText}>+</Text>
        </Pressable>
      </View>
      <View style={styles.range}>
        {Array.from({ length: MAX_BOARD_SIZE - MIN_BOARD_SIZE + 1 }, (_, index) => {
          const size = MIN_BOARD_SIZE + index;
          return <Text key={size} style={[styles.rangeText, value === size && styles.activeRange]}>{size} × {size}</Text>;
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: spacing.xs },
  label: { color: colors.textSecondary, fontSize: typography.size.xs, fontWeight: '900', letterSpacing: 1.5 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepButton: {
    width: 44, height: 44, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center',
    backgroundColor: cabinet.buttonFace, borderBottomWidth: 4, borderBottomColor: cabinet.buttonLip,
  },
  stepText: { color: cabinet.buttonInk, fontSize: typography.size.lg, fontWeight: '900' },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.35 },
  track: { flex: 1, height: 44, justifyContent: 'center' },
  rail: { position: 'absolute', top: 22 - TRACK_HEIGHT / 2, left: 0, right: 0, height: TRACK_HEIGHT, borderRadius: TRACK_HEIGHT / 2, backgroundColor: cabinet.edge },
  fill: { position: 'absolute', top: 22 - TRACK_HEIGHT / 2, left: 0, height: TRACK_HEIGHT, borderRadius: TRACK_HEIGHT / 2, backgroundColor: colors.accent },
  tick: { position: 'absolute', top: 20.5, width: 3, height: 3, borderRadius: 2, backgroundColor: cabinet.inset },
  thumb: {
    position: 'absolute', top: 22 - THUMB / 2, width: THUMB, height: THUMB, borderRadius: THUMB / 2,
    backgroundColor: colors.textPrimary, borderWidth: 3, borderColor: colors.accent,
  },
  range: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 44 + spacing.sm },
  rangeText: { color: colors.textSecondary, fontSize: typography.size.xs },
  activeRange: { color: colors.accent, fontWeight: '800' },
});
