import React from 'react';
import { Group, PaintStyle, Picture, Skia, TileMode, vec, type SkPicture } from '@shopify/react-native-skia';
import { getBlockPalette } from './palette';
import { blockMetrics, type BlockLook } from './renderingUtils';

export interface BlockProps extends BlockLook {
  /** Top-left of the block in canvas pixels. */
  x: number;
  y: number;
  size: number;
  colorIndex: number;
  opacity?: number;
}

const pictures = new Map<string, SkPicture>();
const MAX_TILE_PICTURES = 96;

/** Cache the immutable drawing commands across board cells, tray pieces, and drag copies. */
export function getBlockPicture(size: number, colorIndex: number, look: BlockLook): SkPicture {
  const m = blockMetrics(size, look);
  const key = [size, colorIndex, m.radius, m.borderWidth, m.highlight, m.shadow].join(':');
  const cached = pictures.get(key);
  if (cached) return cached;

  const palette = getBlockPalette(colorIndex);
  const recorder = Skia.PictureRecorder();
  const canvas = recorder.beginRecording();
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  const rounded = (x: number, y: number, width: number, height: number, radius: number) =>
    Skia.RRectXY(Skia.XYWHRect(x, y, width, height), radius, radius);

  if (m.shadow > 0) {
    paint.setColor(Skia.Color(`rgba(0,0,0,${0.3 * m.shadow})`));
    canvas.drawRRect(rounded(0, size * 0.07, size, size, m.radius), paint);
  }
  paint.setColor(Skia.Color(palette.dark));
  canvas.drawRRect(rounded(0, 0, size, size, m.radius), paint);

  paint.setShader(Skia.Shader.MakeLinearGradient(
    vec(0, 0), vec(size * 0.55, m.faceHeight),
    [Skia.Color(palette.light), Skia.Color(palette.base), Skia.Color(palette.dark)], [0, 0.68, 1], TileMode.Clamp,
  ));
  canvas.drawRRect(rounded(0, 0, size, m.faceHeight, m.radius), paint);
  paint.setShader(null);

  if (m.borderWidth > 0) {
    paint.setColor(Skia.Color('rgba(255,255,255,0.16)'));
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(m.borderWidth);
    canvas.drawRRect(rounded(
      m.borderWidth / 2, m.borderWidth / 2, size - m.borderWidth, m.faceHeight - m.borderWidth,
      Math.max(0, m.radius - m.borderWidth / 2),
    ), paint);
    paint.setStyle(PaintStyle.Fill);
  }
  if (m.highlight > 0) {
    const bevel = size * 0.085;
    paint.setShader(Skia.Shader.MakeLinearGradient(
      vec(0, 0), vec(size, m.faceHeight),
      [Skia.Color(`rgba(255,255,255,${0.42 * m.highlight})`), Skia.Color('#FFFFFF00'), Skia.Color('#080C291C')],
      [0, 0.52, 1], TileMode.Clamp,
    ));
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(Math.max(1, size * 0.045));
    canvas.drawRRect(rounded(bevel, bevel, size - bevel * 2, m.faceHeight - bevel * 2, m.radius * 0.65), paint);
    paint.setStyle(PaintStyle.Fill);
    paint.setShader(null);
  }

  const picture = recorder.finishRecordingAsPicture();
  if (pictures.size >= MAX_TILE_PICTURES) {
    const oldest = pictures.keys().next().value;
    if (oldest !== undefined) pictures.delete(oldest);
  }
  pictures.set(key, picture);
  return picture;
}

/** Tile art stays fixed while position, scale, and opacity are applied by the scene. */
export const Block = React.memo(function BlockImpl({
  x, y, size, colorIndex, opacity = 1, scale = 1, ...look
}: BlockProps) {
  const picture = getBlockPicture(size, colorIndex, look);
  const offset = size * (1 - scale) / 2;
  return (
    <Group opacity={opacity} transform={[{ translateX: x + offset }, { translateY: y + offset }, { scale }]}>
      <Picture picture={picture} />
    </Group>
  );
});
