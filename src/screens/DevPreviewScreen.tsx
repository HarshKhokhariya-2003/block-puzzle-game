import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Canvas } from '@shopify/react-native-skia';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { GameBackground } from '../components/game/GameBackground';
import { GameOverOverlay } from '../components/modals/GameOverOverlay';
import { GameHUD } from '../components/game/GameHUD';
import { FullscreenAdPreview } from '../components/game/FullscreenAdPreview';
import { PrimaryButton } from '../components/common/PrimaryButton';
import { BoardCanvas } from '../game/rendering/BoardCanvas';
import { ShapeRenderer } from '../game/rendering/ShapeRenderer';
import { Block } from '../game/rendering/BlockRenderer';
import type { PreviewState } from '../game/rendering/GhostPreview';
import { BOARD_PRESETS } from '../game/rendering/devPresets';
import { BLOCK_PALETTES } from '../game/rendering/palette';
import { computeGameLayout } from '../game/layout/boardLayout';
import { requireShape, SHAPES } from '../game/shapes/registry';
import { checkPlacement } from '../game/engine/placement';
import { boardFromRows, createNewGame, executeMove } from '../game/engine';
import { LineClearReward } from '../components/game/LineClearReward';
import { HighScoreReward } from '../components/game/HighScoreReward';
import type { MoveSuccess } from '../game/types/game.types';
import { useMotionEnabled } from '../hooks/useMotionEnabled';
import { colors, radii, spacing } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'DevPreview'>;
type Tab = 'Shapes' | 'Board' | 'Ghost' | 'Score' | 'Ads';
const TABS: Tab[] = ['Shapes', 'Board', 'Ghost', 'Score', 'Ads'];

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
  const [adFormat, setAdFormat] = useState<'rewarded' | 'interstitial'>('rewarded');
  const [presetIdx, setPresetIdx] = useState(1);
  const [shapeIdx, setShapeIdx] = useState(0);
  const [colorIdx, setColorIdx] = useState(0);
  const [anchor, setAnchor] = useState({ row: 3, col: 3 });
  const [score, setScore] = useState(120);
  const [combo, setCombo] = useState(0);
  const [moveKey, setMoveKey] = useState(0);
  const [gain, setGain] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [recordMove, setRecordMove] = useState<number | null>(null);
  const [simple, setSimple] = useState(false);
  const [reduceDemoMotion, setReduceDemoMotion] = useState(false);
  const [clearDemo, setClearDemo] = useState<MoveSuccess | null>(null);
  const motion = useMotionEnabled() && !reduceDemoMotion;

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

  const previewClear = (kind: 'placement' | 'row' | 'column' | 'cross' | 'triple' | 'quad' | 'record') => {
    const state = createNewGame(42);
    const square = kind === 'triple' || kind === 'quad';
    const horizontal = square ? [3, 4] : kind === 'row' || kind === 'cross' || kind === 'record' ? [3] : [];
    const vertical = kind === 'quad' ? [3, 4] : kind === 'column' || kind === 'cross' || kind === 'triple' ? [3] : [];
    const demoBoard = boardFromRows(Array.from({ length: 8 }, (_row, row) =>
      Array.from({ length: 8 }, (_col, col) => {
        const covered = row === 3 && col === 3 || square && row >= 3 && row <= 4 && col >= 3 && col <= 4;
        return !covered && (horizontal.includes(row) || vertical.includes(col)) ? String((row + col) % 8) : '.';
      }).join('')));
    const result = executeMove({
      ...state, board: demoBoard, score, combo, moveCount: moveKey,
      tray: [{ shape: requireShape(square ? 'sq2_0' : 'dot_0'), color: 3 }, null, null],
    }, 0, 3, 3);
    if (!result.ok) return;
    setClearDemo(result);
    setCombo(result.combo.after);
    if (kind === 'record') setRecordMove(result.state.moveCount);
    setScore(result.state.score);
    setGain(kind === 'placement' ? result.points.total : 0);
    setMoveKey(result.state.moveCount);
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
            <GameHUD score={score} best={Math.max(score, 500)} combo={combo} gain={gain} moveKey={moveKey} recordMove={recordMove} onPause={() => {}} />
            <View style={styles.row}>
              <Chip label="+10" onPress={() => addScore(10)} />
              <Chip label="+100" onPress={() => addScore(100)} />
              <Chip label="+1234" onPress={() => addScore(1234)} />
              <Chip label="Combo +" onPress={() => setCombo(c => c + 1)} />
              <Chip label="New best" onPress={() => { addScore(Math.max(10, 510 - score)); setRecordMove(moveKey + 1); }} />
              <Chip label="Reset" onPress={() => { setScore(0); setCombo(0); setGain(0); setRecordMove(null); setClearDemo(null); }} />
              <Chip label="Results" onPress={() => setShowResults(true)} />
              <Chip label="Placement" onPress={() => previewClear('placement')} />
              <Chip label="Row clear" onPress={() => previewClear('row')} />
              <Chip label="Column clear" onPress={() => previewClear('column')} />
              <Chip label="Two lines" onPress={() => previewClear('cross')} />
              <Chip label="Three lines" onPress={() => previewClear('triple')} />
              <Chip label="Four lines" onPress={() => previewClear('quad')} />
              <Chip label="Record clear" onPress={() => previewClear('record')} />
              <Chip label={reduceDemoMotion ? 'Motion: reduced' : 'Motion: full'} active={reduceDemoMotion}
                onPress={() => { setReduceDemoMotion(reduced => !reduced); setClearDemo(null); }} />
            </View>
            {clearDemo && (
              <View style={styles.center}>
                <BoardCanvas board={clearDemo.state.board} layout={layout} simple={simple} motion={motion}
                  landing={clearDemo} record={recordMove === clearDemo.state.moveCount ? clearDemo : null}
                  clear={clearDemo.linesCleared ? { key: clearDemo.state.moveCount, result: clearDemo, motion } : null} />
                {clearDemo.linesCleared > 0 && recordMove !== clearDemo.state.moveCount && (
                  <LineClearReward key={clearDemo.state.moveCount} lines={clearDemo.linesCleared} points={clearDemo.points.total}
                    combo={clearDemo.combo.after} centerY={layout.boardSize / 2} boardSize={layout.boardSize}
                    motion={motion} lowEffects={simple} />
                )}
                {recordMove === clearDemo.state.moveCount && (
                  <HighScoreReward key={`high-score:${recordMove}`} boardSize={layout.boardSize}
                    centerY={layout.boardSize / 2} motion={motion} lowEffects={simple} move={clearDemo} />
                )}
              </View>
            )}
          </>
        )}

        {tab === 'Ads' && (
          <>
            <View style={styles.row}>
              <Chip label="Rewarded" active={adFormat === 'rewarded'} onPress={() => setAdFormat('rewarded')} />
              <Chip label="Interstitial" active={adFormat === 'interstitial'} onPress={() => setAdFormat('interstitial')} />
            </View>
            <FullscreenAdPreview key={adFormat} format={adFormat} />
          </>
        )}
        <PrimaryButton label="Back" variant="secondary" onPress={() => navigation.goBack()} />
      </ScrollView>
      {showResults && (
        <GameOverOverlay score={score} best={Math.max(score, 500)} lines={6} combo={3} newBest={score > 500}
          onRestart={() => { setShowResults(false); setScore(0); setCombo(0); setGain(0); setRecordMove(null); setClearDemo(null); }}
          onHome={() => navigation.popTo('Home')} />
      )}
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
  chip: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radii.md, backgroundColor: colors.surface },
  chipActive: { backgroundColor: colors.accent },
  chipText: { color: colors.textSecondary, fontWeight: '800', fontSize: 13 },
  chipTextActive: { color: colors.boardBg },
});
