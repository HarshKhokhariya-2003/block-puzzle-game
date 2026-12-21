import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Canvas } from '@shopify/react-native-skia';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GameBackground } from '../components/game/GameBackground';
import { GameHUD } from '../components/game/GameHUD';
import { PrimaryButton } from '../components/common/PrimaryButton';
import { BoardCanvas } from '../game/rendering/BoardCanvas';
import { ShapeRenderer } from '../game/rendering/ShapeRenderer';
import { Block } from '../game/rendering/BlockRenderer';
import type { PreviewState } from '../game/rendering/GhostPreview';
import { BOARD_PRESETS } from '../game/rendering/devPresets';
import { BLOCK_PALETTES } from '../game/rendering/palette';
import { computeGameLayout } from '../game/layout/boardLayout';
import { SHAPES } from '../game/shapes/registry';
import { checkPlacement } from '../game/engine/placement';
import { colors, radii, spacing } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'DevPreview'>;
type Tab = 'Shapes' | 'Board' | 'Ghost' | 'Score';
const TABS: Tab[] = ['Shapes', 'Board', 'Ghost', 'Score'];

/**
 * DEVELOPMENT ONLY: registered in the navigator only when __DEV__ is true, so it is not part
 * of release builds. It previews rendering states without touching the real game store.
 */
export function DevPreviewScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const layout = useMemo(
    () => computeGameLayout({ width, height: height * 0.9, insetTop: insets.top, insetBottom: insets.bottom }),
    [width, height, insets.top, insets.bottom],
  );
  const [tab, setTab] = useState<Tab>('Board');
  const [presetIdx, setPresetIdx] = useState(1);
  const [shapeIdx, setShapeIdx] = useState(0);
  const [colorIdx, setColorIdx] = useState(0);
  const [anchor, setAnchor] = useState({ row: 3, col: 3 });
  const [score, setScore] = useState(120);
  const [combo, setCombo] = useState(0);
  const [moveKey, setMoveKey] = useState(0);
  const [gain, setGain] = useState(0);
  const [simple, setSimple] = useState(false);

  const board = useMemo(() => (BOARD_PRESETS[presetIdx] ?? BOARD_PRESETS[0]!).build(), [presetIdx]);
  const shape = SHAPES[shapeIdx] ?? SHAPES[0]!;
  const preview: PreviewState | null =
    tab === 'Ghost'
      ? { shape, color: colorIdx, row: anchor.row, col: anchor.col, valid: checkPlacement(board, shape, anchor.row, anchor.col) === 'ok' }
      : null;

  const cols = Math.max(3, Math.floor((width - spacing.xl * 2) / 78));
  const cellW = (width - spacing.xl * 2) / cols;
  const rows = Math.ceil(SHAPES.length / cols);

  const move = (dr: number, dc: number) => setAnchor(a => ({ row: a.row + dr, col: a.col + dc }));
  const addScore = (n: number) => {
    setScore(s => s + n);
    setGain(n);
    setMoveKey(k => k + 1);
  };

  return (
    <GameBackground>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.xl, paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <Text style={styles.title}>DEV PREVIEW (debug builds only)</Text>
        <View style={styles.row}>
          {TABS.map(t => (
            <Chip key={t} label={t} active={t === tab} onPress={() => setTab(t)} />
          ))}
          <Chip label={simple ? 'Low fx: on' : 'Low fx: off'} active={simple} onPress={() => setSimple(v => !v)} />
        </View>

        {tab === 'Shapes' && (
          <Canvas style={{ width: width - spacing.lg * 2, height: rows * cellW }}>
            {SHAPES.map((s, i) => {
              const cell = Math.min(14, (cellW * 0.8) / 5);
              const col = i % cols;
              const row = Math.floor(i / cols);
              return (
                <ShapeRenderer
                  key={s.id}
                  shape={s}
                  colorIndex={i % 8}
                  x={col * cellW + (cellW - s.width * cell) / 2}
                  y={row * cellW + (cellW - s.height * cell) / 2}
                  cell={cell}
                  gap={2}
                  {...(simple ? { highlight: 0, shadow: 0 } : {})}
                />
              );
            })}
          </Canvas>
        )}

        {(tab === 'Board' || tab === 'Ghost') && (
          <>
            <View style={styles.row}>
              {BOARD_PRESETS.map((p, i) => (
                <Chip key={p.id} label={p.label} active={i === presetIdx} onPress={() => setPresetIdx(i)} />
              ))}
            </View>
            <View style={styles.center}>
              <BoardCanvas board={board} layout={layout} preview={preview} simple={simple} />
            </View>
            <Canvas style={[styles.swatches, { width: width - spacing.lg * 2 }]}>
              {BLOCK_PALETTES.map((_, i) => (
                <Block key={i} x={i * 44 + 4} y={4} size={36} colorIndex={i} {...(simple ? { highlight: 0, shadow: 0 } : {})} />
              ))}
            </Canvas>
          </>
        )}

        {tab === 'Ghost' && (
          <>
            <View style={styles.row}>
              <Chip label="Shape ◀" onPress={() => setShapeIdx(i => (i + SHAPES.length - 1) % SHAPES.length)} />
              <Chip label={shape.id} active />
              <Chip label="▶" onPress={() => setShapeIdx(i => (i + 1) % SHAPES.length)} />
              <Chip label="Color" onPress={() => setColorIdx(i => (i + 1) % 8)} />
            </View>
            <View style={styles.row}>
              <Chip label="◀" onPress={() => move(0, -1)} />
              <Chip label="▲" onPress={() => move(-1, 0)} />
              <Chip label="▼" onPress={() => move(1, 0)} />
              <Chip label="▶" onPress={() => move(0, 1)} />
              <Text style={styles.label}>
                ({anchor.row},{anchor.col}) {preview?.valid ? 'valid' : 'INVALID'}
              </Text>
            </View>
          </>
        )}

        {tab === 'Score' && (
          <>
            <GameHUD score={score} best={Math.max(score, 500)} combo={combo} gain={gain} moveKey={moveKey} onPause={() => {}} />
            <View style={styles.row}>
              <Chip label="+10" onPress={() => addScore(10)} />
              <Chip label="+100" onPress={() => addScore(100)} />
              <Chip label="+1234" onPress={() => addScore(1234)} />
              <Chip label="Combo +" onPress={() => setCombo(c => c + 1)} />
              <Chip label="Reset" onPress={() => { setScore(0); setCombo(0); setGain(0); }} />
            </View>
          </>
        )}

        <PrimaryButton label="Back" variant="secondary" onPress={() => navigation.goBack()} />
      </ScrollView>
    </GameBackground>
  );
}

function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.accent, fontWeight: '900', textAlign: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center' },
  swatches: { height: 44 },
  label: { color: colors.textSecondary, fontWeight: '700' },
  chip: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radii.pill, backgroundColor: colors.surface },
  chipActive: { backgroundColor: colors.block.orange },
  chipText: { color: colors.textSecondary, fontWeight: '800', fontSize: 13 },
  chipTextActive: { color: colors.textPrimary },
});
