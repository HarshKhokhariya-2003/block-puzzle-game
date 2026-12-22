import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PauseButton } from './PauseButton';
import { BestScoreDisplay } from './BestScoreDisplay';
import { ScoreDisplay } from './ScoreDisplay';
import { ComboIndicator } from './ComboIndicator';
import { comboMultiplier } from '../../game/engine/scoring';

interface Props {
  score: number;
  best: number;
  combo: number;
  gain?: number;
  moveKey?: number;
  recordMove?: number | null;
  animateScore?: boolean;
  onPause: () => void;
}

/** Top bar: pause on the left, best + current score in the middle, combo on the right. */
export const GameHUD = React.memo(function GameHUDImpl({ score, best, combo, gain, moveKey, recordMove, animateScore, onPause }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.side}>
        <PauseButton onPress={onPause} />
      </View>
      <View style={styles.center}>
        <ScoreDisplay score={score} gain={gain} moveKey={moveKey} animateScore={animateScore} />
        <BestScoreDisplay best={best} recordMove={recordMove} />
      </View>
      <ComboIndicator combo={combo} multiplier={comboMultiplier(combo)} />
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  side: { width: 62, alignItems: 'flex-start' },
  center: { flex: 1, alignItems: 'center', minWidth: 0 },
});
