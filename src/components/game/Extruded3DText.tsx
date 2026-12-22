import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface Props {
  text: string;
  fontSize: number;
  /** Colour of the front face. */
  face: string;
  /** Colour of the extruded side. */
  side: string;
  /** Number of side layers; each is 1px further down and right than the last. */
  depth?: number;
}

/**
 * Big 3D-looking title built from plain Text: darker copies stacked behind a bright front face,
 * with a glossy highlight on the upper half. No extra dependency, so it works on both platforms.
 */
export function Extruded3DText({ text, fontSize, face, side, depth = 10 }: Props) {
  const lineHeight = fontSize * 1.1;
  const base = { fontSize, lineHeight };
  const sideLayers = Array.from({ length: depth }, (_, i) => i + 1);
  return (
    <View style={styles.wrap} accessible={false}>
      {sideLayers.map(i => (
        <Text key={i} numberOfLines={1}
          style={[styles.layer, base, { color: side, transform: [{ translateX: i * 0.9 }, { translateY: i }] }]}>
          {text}
        </Text>
      ))}
      <Text numberOfLines={1} style={[styles.face, base, { color: face }]}>{text}</Text>
      <View pointerEvents="none" style={[styles.gloss, { height: lineHeight * 0.5 }]}>
        <Text numberOfLines={1} style={[styles.face, base, styles.glossText]}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  layer: { position: 'absolute', left: 0, right: 0, top: 0, textAlign: 'center', fontWeight: '900', letterSpacing: 2, includeFontPadding: false },
  face: { textAlign: 'center', fontWeight: '900', letterSpacing: 2, includeFontPadding: false },
  gloss: { position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden' },
  glossText: { color: 'rgba(255,255,255,0.45)' },
});
