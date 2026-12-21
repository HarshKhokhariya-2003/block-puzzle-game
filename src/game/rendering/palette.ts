import { colors } from '../../theme';
import { darken, lighten } from '../../utils/color';

export interface BlockPalette {
  /** Top of the face gradient. */
  readonly light: string;
  /** Main color / bottom of the face gradient. */
  readonly base: string;
  /** Visible bottom edge (gives the soft 3D depth). */
  readonly dark: string;
}

/** Index in this list = the color index stored in board cells (0..7). */
const ORDER = ['blue', 'purple', 'orange', 'green', 'yellow', 'red', 'cyan', 'pink'] as const;

export const BLOCK_PALETTES: ReadonlyArray<BlockPalette> = ORDER.map(name => {
  const base = colors.block[name];
  return { light: lighten(base, 0.28), base, dark: darken(base, 0.35) };
});

export function getBlockPalette(colorIndex: number): BlockPalette {
  return BLOCK_PALETTES[((colorIndex % BLOCK_PALETTES.length) + BLOCK_PALETTES.length) % BLOCK_PALETTES.length] as BlockPalette;
}
