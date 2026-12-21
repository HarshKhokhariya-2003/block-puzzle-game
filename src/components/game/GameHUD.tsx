import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PauseButton } from './PauseButton';
import { BestScoreDisplay } from './BestScoreDisplay';
import { ScoreDisplay } from './ScoreDisplay';
import { ComboIndicator } from './ComboIndicator';

interface Props {
  score: number;
  best: number;
  combo: number;
  gain?: number;
  moveKey?: number;
  onPause: () => void;
}

/** Top bar: pause on the left, best + current score in the middle, combo on the right. */
export const GameHUD = React.memo(function GameHUDImpl({ score, best, combo, gain, moveKey, onPause }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.side}>
        <PauseButton onPress={onPause} />
      </View>
      <View style={styles.center}>
        <BestScoreDisplay best={best} />
        <ScoreDisplay score={score} gain={gain} moveKey={moveKey} />
      </View>
      <ComboIndicator combo={combo} />
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  side: { width: 64, alignItems: 'flex-start' },
  center: { alignItems: 'center' },
});
