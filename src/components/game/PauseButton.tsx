import React from 'react';
import { IconButton } from '../common/IconButton';

export const PauseButton = React.memo(function PauseButtonImpl({ onPress }: { onPress: () => void }) {
  return <IconButton icon="pause" accessibilityLabel="Pause game" onPress={onPress} />;
});
