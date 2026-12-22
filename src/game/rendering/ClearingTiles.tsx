import React, { useMemo } from 'react';
import { Atlas, FilterMode, Group, MipmapMode, Picture, Skia, useColorBuffer, useRSXformBuffer, type SkImage } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { COLOR_COUNT } from '../engine/config';
import { getBlockPicture } from './BlockRenderer';
import { SIMPLE_LOOK } from './renderingUtils';

export interface ClearingTile {
  x: number;
  y: number;
  color: number;
  delay: number;
}

const scaleFactor = 2;
const sheets = new Map<string, SkImage>();
const sampling = { filter: FilterMode.Linear, mipmap: MipmapMode.None };

function tileSheet(size: number, simple: boolean) {
  const key = `${size}:${simple}`;
  const cached = sheets.get(key);
  if (cached) return cached;
  const pitch = Math.ceil(size * scaleFactor) + 2;
  const surface = Skia.Surface.Make(pitch * COLOR_COUNT, pitch);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  for (let i = 0; i < COLOR_COUNT; i++) {
    canvas.save();
    canvas.translate(i * pitch + 1, 1);
    canvas.scale(scaleFactor, scaleFactor);
    canvas.drawPicture(getBlockPicture(size, i, simple ? SIMPLE_LOOK : {}));
    canvas.restore();
  }
  const image = surface.makeImageSnapshot();
  if (sheets.size === 4) {
    const first = sheets.keys().next().value;
    if (first !== undefined) sheets.delete(first);
  }
  sheets.set(key, image);
  return image;
}

function localProgress(progress: number, delay: number) {
  'worklet';
  return Math.max(0, Math.min(1, (progress - delay) / 0.59));
}

/** One atlas with reusable transform and alpha buffers for the entire clear. */
export function ClearingTiles({ tiles, size, simple, progress }: {
  tiles: readonly ClearingTile[];
  size: number;
  simple: boolean;
  progress: SharedValue<number>;
}) {
  const pitch = Math.ceil(size * scaleFactor) + 2;
  const sprites = useMemo(() => tiles.map(tile => (
    Skia.XYWHRect(tile.color * pitch + 1, 1, size * scaleFactor, size * scaleFactor)
  )), [tiles, pitch, size]);
  const transforms = useRSXformBuffer(tiles.length, (transform, index) => {
    'worklet';
    const { x, y, delay } = tiles[index]!;
    const t = localProgress(progress.value, delay);
    const scale = 1 + Math.sin(t * Math.PI) * 0.09 - t * t * 0.75;
    const inset = size * (1 - scale) / 2;
    transform.set(scale / scaleFactor, 0, x + inset, y + inset);
  });
  const colors = useColorBuffer(tiles.length, (color, index) => {
    'worklet';
    const t = localProgress(progress.value, tiles[index]!.delay);
    color[0] = 1;
    color[1] = 1;
    color[2] = 1;
    color[3] = 1 - Math.max(0, (t - 0.18) / 0.82);
  });
  const atlas = tileSheet(size, simple);
  const openingFrame = useMemo(() => {
    const recorder = Skia.PictureRecorder();
    const canvas = recorder.beginRecording();
    for (const { x, y, color } of tiles) {
      canvas.save();
      canvas.translate(x, y);
      canvas.drawPicture(getBlockPicture(size, color, simple ? SIMPLE_LOOK : {}));
      canvas.restore();
    }
    return recorder.finishRecordingAsPicture();
  }, [tiles, size, simple]);
  const hasAtlas = atlas !== null;
  const ready = useDerivedValue(() => progress.value > 0 && hasAtlas ? 1 : 0);
  const initialOpacity = useDerivedValue(() => 1 - ready.value);
  return (
    <>
      <Group opacity={initialOpacity}><Picture picture={openingFrame} /></Group>
      <Group opacity={ready}>
        <Atlas image={atlas} sprites={sprites} transforms={transforms} colors={colors}
          colorBlendMode="modulate" sampling={sampling} />
      </Group>
    </>
  );
}
