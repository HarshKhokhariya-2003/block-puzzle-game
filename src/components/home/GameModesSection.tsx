import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '../common/Icon';
import { colors, radii, spacing, typography } from '../../theme';
import { cabinet } from '../../theme/colors';

interface ModeTileProps {
  title: string;
  icon: IconName;
}

function ModeTile({ title, icon }: ModeTileProps) {
  return (
    <View style={styles.tile} accessibilityRole="text" accessibilityLabel={`${title}, coming soon`}>
      <Icon name={icon} size={15} color={colors.textSecondary} />
      <Text style={styles.title} numberOfLines={1}>{title}</Text>
    </View>
  );
}

export const GameModesSection = React.memo(function GameModesSectionImpl() {
  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>Coming soon</Text>
      <View style={styles.row}>
        <ModeTile title="Daily" icon="calendar" />
        <ModeTile title="Timed" icon="timer" />
        <ModeTile title="Challenge" icon="target" />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: spacing.sm },
  heading: { color: colors.textSecondary, fontSize: typography.size.xs, fontWeight: '700', marginLeft: spacing.xs },
  row: { flexDirection: 'row', width: '100%', borderRadius: radii.md, borderWidth: 1, borderColor: cabinet.subtleEdge },
  tile: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
    paddingVertical: spacing.sm, paddingHorizontal: spacing.xs,
  },
  title: { color: colors.textSecondary, fontSize: typography.size.xs, fontWeight: '700', flexShrink: 1 },
});
