import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '../common/PrimaryButton';
import { Icon } from '../common/Icon';
import { GameDialog } from './GameDialog';
import { GameConfirmation } from './GameConfirmation';
import { PreferencesPanel } from '../common/PreferencesPanel';
import { colors, radii, spacing, typography } from '../../theme';
import { cabinet, hudColors } from '../../theme/colors';

interface Props {
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  /** The daily challenge is one attempt per day, so it cannot be restarted. */
  canRestart?: boolean;
}

export function PauseOverlay({ onResume, onRestart, onHome, canRestart = true }: Props) {
  const [confirmRestart, setConfirmRestart] = useState(false);
  const closeConfirmation = () => setConfirmRestart(false);

  return (
    <>
      <GameDialog>
        <View style={styles.heading}>
          <View style={styles.pauseMark} importantForAccessibility="no-hide-descendants">
            <Icon name="pause" size={22} color={cabinet.scoreGold} />
          </View>
          <Text accessibilityRole="header" style={styles.title}>Paused</Text>
        </View>
        <PreferencesPanel />
        <PrimaryButton label="Resume" onPress={onResume} style={styles.resume} />
        <View style={styles.actions}>
          {canRestart && (
            <View style={styles.actionSlot}>
              <PrimaryButton label="Restart" variant="secondary" style={styles.secondary} onPress={() => setConfirmRestart(true)} />
            </View>
          )}
          <View style={styles.actionSlot}>
            <PrimaryButton label="Home" variant="secondary" style={styles.secondary} onPress={onHome} />
          </View>
        </View>
      </GameDialog>
      {confirmRestart && (
        <GameConfirmation title="Restart game?" message="This replaces your saved game with a new board."
          confirmLabel="Restart" onCancel={closeConfirmation} onConfirm={() => {
            closeConfirmation();
            onRestart();
          }} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingBottom: spacing.xs },
  pauseMark: {
    width: 43, height: 43, alignItems: 'center', justifyContent: 'center', borderRadius: 13,
    backgroundColor: hudColors.well, borderWidth: 1, borderTopColor: '#927754', borderColor: cabinet.subtleEdge,
    borderBottomWidth: 3, borderBottomColor: cabinet.bottomLip,
  },
  title: { color: colors.textPrimary, fontSize: typography.size.xl, fontWeight: '900' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  actionSlot: { flex: 1 },
  resume: { borderRadius: radii.md, paddingVertical: spacing.md },
  secondary: { borderRadius: radii.md, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, minHeight: 46 },
});
