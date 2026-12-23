import { useCallback, useEffect, useRef, useState } from 'react';
import { AdEventType, RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';
import { prepareTestAds } from '../services/ads/testAds';
import type { SavedGame } from '../services/persistence/savedGame';
import { useGameStore } from '../store/gameStore';

export function useSecondChanceAd(enabled: boolean) {
  const ad = useRef<RewardedAd | null>(null);
  const pending = useRef<SavedGame | null>(null);
  const busy = useRef(false);
  const [ready, setReady] = useState(false);
  const [showing, setShowing] = useState(false);

  useEffect(() => {
    if (!enabled || !__DEV__) return;
    const rewarded = RewardedAd.createForAdRequest(TestIds.REWARDED, { requestNonPersonalizedAdsOnly: true });
    let active = true;
    ad.current = rewarded;
    const off = rewarded.addAdEventsListener(({ type }) => {
      switch (type) {
        case RewardedAdEventType.LOADED:
          pending.current = null;
          setReady(true);
          break;
        case RewardedAdEventType.EARNED_REWARD: {
          const save = pending.current;
          pending.current = null;
          if (save) useGameStore.getState().continueWithReward(save);
          break;
        }
        case AdEventType.CLOSED:
          busy.current = false;
          setShowing(false);
          rewarded.load();
          break;
        case AdEventType.ERROR:
          busy.current = false;
          pending.current = null;
          setReady(false);
          setShowing(false);
          break;
      }
    });
    prepareTestAds().then(allowed => { if (allowed && active) rewarded.load(); });
    return () => {
      active = false;
      off();
      ad.current = null;
      pending.current = null;
      busy.current = false;
    };
  }, [enabled]);

  const show = useCallback(() => {
    const rewarded = ad.current;
    const save = useGameStore.getState().savedGame;
    if (!rewarded?.loaded || busy.current || save?.state.phase !== 'gameOver') return;
    busy.current = true;
    pending.current = save;
    setReady(false);
    setShowing(true);
    rewarded.show().catch(() => {
      if (ad.current !== rewarded) return;
      busy.current = false;
      pending.current = null;
      setShowing(false);
      rewarded.load();
    });
  }, []);

  return { canOffer: enabled && ready, showing: enabled && showing, show };
}
