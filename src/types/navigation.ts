export type RootStackParamList = {
  Splash: undefined;
  Home: undefined;
  Game: { mode: 'classic' | 'daily' | 'timed' | 'challenge'; resume?: boolean } | undefined;
  Settings: undefined;
  Statistics: undefined;
  DevPreview: undefined;
};
