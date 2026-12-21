import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '../common/Icon';
import { colors, spacing, typography } from '../../theme';

export const BestScoreDisplay = React.memo(function BestScoreDisplayImpl({ best }: { best: number }) {
  return (
    <View style={styles.row} accessibilityLabel={`Best score ${best}`}>
      <Icon name="trophy" size={18} color={colors.accent} />
      <Text style={styles.text}>{best.toLocaleString()}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  text: { color: colors.accent, fontSize: typography.size.md, fontWeight: '900', letterSpacing: 0.5 },
});
