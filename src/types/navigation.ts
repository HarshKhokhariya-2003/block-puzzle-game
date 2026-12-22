import type { Difficulty } from '../game/engine/config';
import type { GameMode } from '../game/types/game.types';

export type RootStackParamList = {
  Splash: undefined;
  Home: undefined;
  Game: { mode: GameMode; resume?: boolean; boardSize?: number; difficulty?: Difficulty | null } | undefined;
  CustomGame: undefined;
  Settings: undefined;
  Statistics: undefined;
  DevPreview: undefined;
};
