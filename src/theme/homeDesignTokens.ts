import { cabinet, colors } from './colors';

/** Home-screen tokens. Built on the global palette; nothing here is a new brand colour. */
export const homeTokens = {
  play: {
    /** Top-to-bottom gradient stops of the PLAY face. */
    gradient: [cabinet.buttonLight, cabinet.buttonFace, '#EC8747'] as const,
    /** Solid bottom lip, gives the button its physical depth. */
    lip: cabinet.buttonLip,
    height: 72,
    breatheScale: 1.015,
    breatheMs: 1700,
  },
  mode: {
    daily: { accent: colors.block.green, tint: 'rgba(51,209,122,0.16)' },
    timed: { accent: colors.block.cyan, tint: 'rgba(46,200,230,0.16)' },
    challenge: { accent: colors.block.pink, tint: 'rgba(255,92,180,0.16)' },
  },
  surface: {
    // Near-opaque so the decorative background blocks never show through card content.
    card: colors.surface,
    cardBorder: cabinet.subtleEdge,
    tile: cabinet.inset,
  },
  nav: {
    height: 74,
    background: 'rgba(12,20,64,0.94)',
    activePill: 'rgba(255,200,61,0.16)',
  },
  entrance: {
    /** Delay between sections when they fade in. */
    staggerMs: 90,
    durationMs: 520,
  },
} as const;
