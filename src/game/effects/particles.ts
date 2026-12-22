export const particleLimits = { normal: 64, low: 16 } as const;

export interface ParticleOrigin {
  x: number;
  y: number;
  color: number;
  delay?: number;
}

export function buildParticles(origins: readonly ParticleOrigin[], count: number, limit: number, cell: number, spread = 1) {
  if (!origins.length) return [];
  const size = Math.min(count, limit);
  return Array.from({ length: size }, (_, index) => {
    const origin = origins[Math.floor(index * origins.length / size)]!;
    const angle = index * 2.399963;
    const speed = cell * (0.75 + (index % 7) * 0.13) * spread;
    return {
      x: origin.x, y: origin.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - cell * 0.34,
      gravity: cell * 0.8,
      delay: origin.delay ?? 0,
      life: 0.48 + (index % 5) * 0.055,
      scale: cell * (0.12 + (index % 4) * 0.034) / 16,
      spin: (index % 2 ? 1 : -1) * (0.9 + (index % 4) * 0.6),
      sprite: origin.color * 3 + index % 3,
    };
  });
}
