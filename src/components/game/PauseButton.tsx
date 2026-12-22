import React from 'react';
import { StyleSheet } from 'react-native';
import { IconButton } from '../common/IconButton';
import { cabinet, hudColors } from '../../theme/colors';

export const PauseButton = React.memo(function PauseButtonImpl({ onPress }: { onPress: () => void }) {
  return <IconButton icon="pause" iconColor={hudColors.gold} accessibilityLabel="Pause game" onPress={onPress} style={styles.key} />;
});

const styles = StyleSheet.create({
  key: { marginLeft: 1, borderRadius: 26, backgroundColor: hudColors.well, borderWidth: 2,
    borderColor: hudColors.edge, borderTopColor: '#8499C3', borderBottomColor: cabinet.bottomLip, borderBottomWidth: 5 },
});
