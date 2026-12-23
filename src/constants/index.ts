export { BOARD_SIZE, TRAY_SIZE } from '../game/engine/config';
export const APP_NAME = 'Blockpatch';
export const APP_WORDMARK = ['Block', 'Patch'] as const;
export const STORAGE_VERSION = 1;
export const STORAGE_KEYS = {
  settings: 'bp:settings',
  stats: 'bp:stats',
  game: 'bp:game',
  daily: 'bp:daily',
} as const;
