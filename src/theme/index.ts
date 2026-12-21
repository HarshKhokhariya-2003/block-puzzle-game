import { colors } from './colors';
import { typography } from './typography';
import { spacing, radii } from './spacing';
import { shadows } from './shadows';
import { timings, springs, boardTokens, blockTokens } from './gameTokens';

export * from './colors';
export * from './typography';
export * from './spacing';
export * from './shadows';
export * from './gameTokens';

export const theme = { colors, spacing, radii, typography, shadows, timings, springs, boardTokens, blockTokens };
export type Theme = typeof theme;
