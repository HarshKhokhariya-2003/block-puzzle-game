import React from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import type { usePanGesture } from 'react-native-gesture-handler';
import type { SlotRect } from '../../game/layout/trayLayout';

interface Props {
  rect: SlotRect;
  gesture: ReturnType<typeof usePanGesture>;
  /** False once the piece has been used; the touch area then does nothing. */
  present: boolean;
}

/**
 * Invisible touch target over one tray slot (the piece itself is drawn by the Skia tray and the
 * floating layer). The whole slot is the hit area, so small pieces are easy to grab.
 */
export const DraggableTrayPiece = React.memo(function DraggableTrayPieceImpl({ rect, gesture, present }: Props) {
  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[styles.slot, { left: rect.x, top: rect.y, width: rect.width, height: rect.height }]}
        collapsable={false}
        pointerEvents={present ? 'auto' : 'none'}
        accessible={present}
        accessibilityRole="adjustable"
        accessibilityLabel={`Block piece ${rect.slot + 1}`}
        accessibilityHint="Drag onto the board to place"
      />
    </GestureDetector>
  );
});

const styles = StyleSheet.create({
  slot: { position: 'absolute' },
});
