import React, { useMemo } from 'react';
import { Atlas, Group, Skia, useRSXformBuffer, type SkImage } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { BLOCK_PALETTES } from '../rendering/palette';
import { buildParticles, type ParticleOrigin } from './particles';

const tile = 16;
let spriteSheet: SkImage | undefined;

function getSpriteSheet() {
  if (spriteSheet) return spriteSheet;
  const surface = Skia.Surface.Make(tile * (BLOCK_PALETTES.length + 1) * 3, tile);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  [...BLOCK_PALETTES.map(palette => palette.light), '#FFE486'].forEach((color, index) => {
    const x = index * tile * 3;
    paint.setColor(Skia.Color(color));
    canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x + 3, 3, 10, 10), 2, 2), paint);
    canvas.drawCircle(x + tile + 8, 8, 5, paint);
    canvas.drawRect(Skia.XYWHRect(x + tile * 2 + 6, 2, 4, 12), paint);
    canvas.drawRect(Skia.XYWHRect(x + tile * 2 + 2, 6, 12, 4), paint);
    paint.setColor(Skia.Color('#FFF8DF'));
    canvas.drawCircle(x + tile + 7, 7, 2.5, paint);
    canvas.drawCircle(x + tile * 2 + 8, 8, 2, paint);
  });
  spriteSheet = surface.makeImageSnapshot();
  return spriteSheet;
}

/** One atlas draw. The worklet mutates a reusable transform per sprite. */
export function ParticleSystem({ origins, count, limit, cell, spread, progress }: {
  origins: readonly ParticleOrigin[];
  count: number;
  limit: number;
  cell: number;
  spread?: number;
  progress: SharedValue<number>;
}) {
  const particles = useMemo(() => buildParticles(origins, count, limit, cell, spread), [cell, count, limit, origins, spread]);
  const sprites = useMemo(() => particles.map(p => Skia.XYWHRect(p.sprite * tile, 0, tile, tile)), [particles]);
  const transforms = useRSXformBuffer(particles.length, (transform, index) => {
    'worklet';
    const p = particles[index]!;
    const t = (progress.value - p.delay) / p.life;
    const opacity = t > 0 && t < 1 ? Math.min(1, t * 12, (1 - t) * 2.3) : 0;
    const scale = p.scale * opacity;
    const c = Math.cos(t * p.spin) * scale;
    const s = Math.sin(t * p.spin) * scale;
    const x = p.x + p.vx * t;
    const y = p.y + p.vy * t + p.gravity * t * t * 0.5;
    transform.set(c, s, x - (c - s) * 8, y - (s + c) * 8);
  });
  const opacity = useDerivedValue(() => Math.min(1, progress.value * 32, (1 - progress.value) * 4));
  return <Group opacity={opacity}><Atlas image={getSpriteSheet()} sprites={sprites} transforms={transforms} /></Group>;
}
