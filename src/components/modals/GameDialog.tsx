import React, { type PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMotionEnabled } from '../../hooks/useMotionEnabled';
import { colors, spacing } from '../../theme';
import { cabinetStyles } from '../../theme/cabinetStyles';

export function GameDialog({ children }: PropsWithChildren) {
  const motion = useMotionEnabled();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.backdrop} accessibilityViewIsModal importantForAccessibility="yes">
      <ScrollView style={styles.scroll} contentContainerStyle={[
        styles.content, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md },
      ]}>
        <Animated.View entering={motion ? FadeInUp.duration(180) : undefined} style={[cabinetStyles.panel, styles.card]}>
          {children}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  scroll: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.lg },
  card: {
    width: '100%', maxWidth: 376, gap: spacing.md, padding: spacing.lg,
  },
});
