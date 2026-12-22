import { Image, Platform } from 'react-native';
import { createSound } from 'react-native-nitro-sound';

const effects = {
  place: require('../../assets/audio/place.wav'),
  invalid: require('../../assets/audio/invalid.wav'),
  clear: require('../../assets/audio/clear.wav'),
  combo: require('../../assets/audio/combo.wav'),
  record: require('../../assets/audio/record.wav'),
  gameOver: require('../../assets/audio/gameover.wav'),
};

export type GameCue = keyof typeof effects;

const background = require('../../assets/audio/background.wav');
let effectPlayer: ReturnType<typeof createSound> | undefined;
let musicPlayer: ReturnType<typeof createSound> | undefined;
let musicEnabled = false;
let effectRun = 0;
let musicRun = 0;

function assetUri(asset: number): string {
  const uri = Image.resolveAssetSource(asset)?.uri;
  if (!uri) throw new Error('Bundled audio asset could not be resolved');
  if (Platform.OS === 'android' && !uri.includes(':')) {
    return `android.resource://com.blockpuzzlegame/raw/${uri}`;
  }
  return uri;
}

export async function playEffect(cue: GameCue): Promise<void> {
  const run = ++effectRun;
  try {
    effectPlayer ??= createSound();
    await effectPlayer.startPlayer(assetUri(effects[cue]));
  } catch (error) {
    if (effectRun === run) console.warn('Could not play game sound', error);
  }
}

export function stopEffects(): void {
  effectRun += 1;
  effectPlayer?.stopPlayer().catch(() => {});
}

async function playMusic(): Promise<void> {
  const run = ++musicRun;
  try {
    if (!musicPlayer) {
      const player = createSound();
      player.addPlaybackEndListener(() => {
        if (musicEnabled) playMusic();
      });
      musicPlayer = player;
    }
    await musicPlayer.startPlayer(assetUri(background));
  } catch (error) {
    if (musicEnabled && musicRun === run) console.warn('Could not play background music', error);
  }
}

export function setMusicEnabled(enabled: boolean): void {
  if (musicEnabled === enabled) return;
  musicEnabled = enabled;
  if (enabled) playMusic();
  else musicPlayer?.stopPlayer().catch(() => {});
}
