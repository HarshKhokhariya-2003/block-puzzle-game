import { useCallback, useEffect, useRef, useState } from 'react';
import { AdEventType, RewardedAd, RewardedAdEventType } from 'react-native-google-mobile-ads';
import { adRequestOptions, adUnit, useAdConsent } from '../services/ads/adMob';
import type { SavedGame } from '../services/persistence/savedGame';
import { useGameStore } from '../store/gameStore';

export function useSecondChanceAd(enabled: boolean) {
  const allowed = useAdConsent(state => state.allowed);
  const unitId = adUnit('rewarded');
  const ad = useRef<RewardedAd | null>(null);
  const pending = useRef<SavedGame | null>(null);
  const busy = useRef(false);
  const [ready, setReady] = useState(false);
  const [showing, setShowing] = useState(false);

  useEffect(() => {
    if (!enabled || !allowed || !unitId) return;
    setReady(false);
    const rewarded = RewardedAd.createForAdRequest(unitId, adRequestOptions);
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
    rewarded.load();
    return () => {
      off();
      rewarded.destroy();
      ad.current = null;
      pending.current = null;
      busy.current = false;
    };
  }, [allowed, enabled, unitId]);

  const show = useCallback(() => {
    const rewarded = ad.current;
    const save = useGameStore.getState().savedGame;
    if (!useAdConsent.getState().allowed || !rewarded?.loaded || busy.current || save?.state.phase !== 'gameOver') return;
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

  return { canOffer: enabled && allowed && ready, showing: enabled && allowed && showing, show };
}
