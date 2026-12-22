import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PauseButton } from './PauseButton';
import { BestScoreDisplay } from './BestScoreDisplay';
import { ScoreDisplay } from './ScoreDisplay';
import { ComboIndicator } from './ComboIndicator';
import { ActiveTimerDisplay } from './TimerDisplay';
import { IconButton } from '../common/IconButton';
import { hudColors } from '../../theme/colors';
import { comboMultiplier } from '../../game/engine/scoring';

interface Props {
  score: number;
  best: number;
  combo: number;
  gain?: number;
  moveKey?: number;
  recordMove?: number | null;
  animateScore?: boolean;
  timed?: boolean;
  onPause: () => void;
  /** Opens settings from the game; omitted where the HUD is shown without navigation (dev preview). */
  onSettings?: () => void;
}

/** Top bar: pause on the left, best + current score in the middle, combo on the right. */
export const GameHUD = React.memo(function GameHUDImpl({ score, best, combo, gain, moveKey, recordMove, animateScore, timed, onPause, onSettings }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.side}>
        <PauseButton onPress={onPause} />
        {onSettings && <IconButton icon="settings" iconColor={hudColors.gold} accessibilityLabel="Settings" onPress={onSettings} style={styles.gear} />}
      </View>
      <View style={styles.center}>
        <ScoreDisplay score={score} gain={gain} moveKey={moveKey} animateScore={animateScore} />
        <BestScoreDisplay best={best} recordMove={recordMove} />
        {timed && <ActiveTimerDisplay />}
      </View>
      <View style={styles.sideEnd}>
        <ComboIndicator combo={combo} multiplier={comboMultiplier(combo)} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  // Both ends are the same width so the score stays centred: two keys on the left, the combo on the right.
  side: { width: 116, flexDirection: 'row', alignItems: 'center', gap: 6 },
  sideEnd: { width: 116, alignItems: 'flex-end' },
  gear: { borderRadius: 26, backgroundColor: hudColors.well, borderWidth: 2, borderColor: hudColors.edge, borderTopColor: '#8499C3', borderBottomWidth: 5 },
  center: { flex: 1, alignItems: 'center', minWidth: 0 },
});
