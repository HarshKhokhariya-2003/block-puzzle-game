import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '../common/Icon';
import { colors, radii, spacing, typography } from '../../theme';
import { cabinet } from '../../theme/colors';

interface ModeTileProps {
  title: string;
  icon: IconName;
  /** Small line under the title, such as today's score or the run length. */
  hint: string;
  onPress?: () => void;
  disabled?: boolean;
}

function ModeTile({ title, icon, hint, onPress, disabled = false }: ModeTileProps) {
  const enabled = !!onPress && !disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${hint}`}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && enabled && styles.pressed]}
    >
      <Icon name={icon} size={15} color={enabled ? colors.textPrimary : colors.textSecondary} />
      <View style={styles.text}>
        <Text style={[styles.title, enabled && styles.titleEnabled]} numberOfLines={1}>{title}</Text>
        <Text style={styles.hint} numberOfLines={1}>{hint}</Text>
      </View>
    </Pressable>
  );
}

interface Props {
  /** Hint under the Daily tile: play prompt, the day's score, or why it is unavailable. */
  dailyHint: string;
  dailyEnabled: boolean;
  timedEnabled: boolean;
  onDaily: () => void;
  onTimed: () => void;
}

export const GameModesSection = React.memo(function GameModesSectionImpl({ dailyHint, dailyEnabled, timedEnabled, onDaily, onTimed }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>Game modes</Text>
      <View style={styles.row}>
        <ModeTile title="Daily" icon="calendar" hint={dailyHint} onPress={onDaily} disabled={!dailyEnabled} />
        <ModeTile title="Timed" icon="timer" hint="2 minutes" onPress={onTimed} disabled={!timedEnabled} />
        <ModeTile title="Challenge" icon="target" hint="Coming soon" />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: spacing.sm },
  heading: { color: colors.textSecondary, fontSize: typography.size.xs, fontWeight: '700', marginLeft: spacing.xs },
  row: { flexDirection: 'row', width: '100%', borderRadius: radii.md, borderWidth: 1, borderColor: cabinet.subtleEdge, overflow: 'hidden' },
  tile: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
    paddingVertical: spacing.sm, paddingHorizontal: spacing.xs,
  },
  pressed: { opacity: 0.7 },
  text: { flexShrink: 1, alignItems: 'flex-start' },
  title: { color: colors.textSecondary, fontSize: typography.size.xs, fontWeight: '800' },
  titleEnabled: { color: colors.textPrimary },
  hint: { color: colors.textSecondary, fontSize: 10 },
});
