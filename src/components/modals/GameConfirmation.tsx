import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../common/Icon';
import { PrimaryButton } from '../common/PrimaryButton';
import { colors, radii, spacing, typography } from '../../theme';
import { cabinet } from '../../theme/colors';
import { GameDialog } from './GameDialog';

interface Props {
  title: string;
  message: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function GameConfirmation({ title, message, confirmLabel, onCancel, onConfirm }: Props) {
  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent onRequestClose={onCancel}>
      <GameDialog>
        <View style={styles.heading}>
          <View style={styles.mark} importantForAccessibility="no-hide-descendants">
            <Icon name="games" size={21} color="#FFAC9E" />
          </View>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        </View>
        <Text style={styles.message}>{message}</Text>
        <View style={styles.actions}>
          <View style={styles.actionSlot}>
            <PrimaryButton label="Cancel" variant="secondary" style={styles.button} onPress={onCancel} />
          </View>
          <View style={styles.actionSlot}>
            <PrimaryButton label={confirmLabel} style={[styles.button, styles.confirm]} onPress={onConfirm} />
          </View>
        </View>
      </GameDialog>
    </Modal>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingBottom: spacing.xs },
  mark: {
    width: 43, height: 43, alignItems: 'center', justifyContent: 'center', borderRadius: 13,
    backgroundColor: '#3A2839', borderWidth: 1, borderColor: cabinet.subtleEdge, borderTopColor: '#BA706A',
    borderBottomWidth: 3, borderBottomColor: cabinet.bottomLip,
  },
  title: { color: colors.textPrimary, fontSize: typography.size.xl, fontWeight: '900', flexShrink: 1 },
  message: { color: colors.textSecondary, fontSize: typography.size.md, lineHeight: 22, marginBottom: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm },
  actionSlot: { flex: 1 },
  button: { borderRadius: radii.md, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, minHeight: 46 },
  confirm: { backgroundColor: '#FFAB9B', borderTopColor: '#FFD3C8', borderBottomColor: '#9D4C47' },
});
