import { StyleSheet } from 'react-native';
import { cabinet, colors } from './colors';
import { radii } from './spacing';

export const cabinetStyles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: cabinet.subtleEdge,
    borderTopColor: cabinet.edge,
    borderBottomWidth: 4,
    borderBottomColor: cabinet.bottomLip,
  },
  well: {
    backgroundColor: cabinet.inset,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: cabinet.subtleEdge,
  },
});
