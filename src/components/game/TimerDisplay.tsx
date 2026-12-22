import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, typography } from '../../theme';
import { hudColors } from '../../theme/colors';
import { useGameStore } from '../../store/gameStore';

/** Formats milliseconds as m:ss, rounding up so the display never shows 0:00 while time remains. */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

/** Countdown for a timed run. Turns red in the last ten seconds. */
export const TimerDisplay = React.memo(function TimerDisplayImpl({ timeLeftMs }: { timeLeftMs: number }) {
  const urgent = timeLeftMs <= 10_000;
  const label = formatCountdown(timeLeftMs);
  return (
    <View style={styles.pill} accessible accessibilityRole="timer" accessibilityLabel={`${label} left`}>
      <Text style={[styles.value, urgent && styles.urgent]}>{label}</Text>
    </View>
  );
});

export function ActiveTimerDisplay() {
  const seconds = useGameStore(state => state.timeLeftMs === null ? null : Math.ceil(state.timeLeftMs / 1000));
  return seconds !== null && <TimerDisplay timeLeftMs={seconds * 1000} />;
}

const styles = StyleSheet.create({
  pill: {
    marginTop: 6, paddingHorizontal: 12, paddingVertical: 3, borderRadius: radii.md,
    backgroundColor: hudColors.well,
  },
  value: { color: colors.textPrimary, fontSize: typography.size.sm, fontWeight: '800', fontVariant: ['tabular-nums'] },
  urgent: { color: colors.accent },
});
