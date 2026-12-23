import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { AdEventType, InterstitialAd } from 'react-native-google-mobile-ads';
import { adRequestOptions, adUnit, useAdConsent } from '../services/ads/adMob';

const replayInterval = 3;
const cooldownMs = 120_000;
const maxAdAgeMs = 55 * 60_000;
let replaysSinceAd = 0;
let lastOpenedAt = 0;

export function useReplayInterstitial(enabled: boolean) {
  const allowed = useAdConsent(state => state.allowed);
  const unitId = adUnit('interstitial');
  const ad = useRef<InterstitialAd | null>(null);
  const onDismiss = useRef<(() => void) | null>(null);
  const loadedAt = useRef(0);
  const [showing, setShowing] = useState(false);
  const [generation, refresh] = useState(0);

  useEffect(() => {
    if (!enabled || !allowed || !unitId) return;
    const interstitial = InterstitialAd.createForAdRequest(unitId, adRequestOptions);
    ad.current = interstitial;
    const finish = () => {
      const resume = onDismiss.current;
      onDismiss.current = null;
      if (!resume) return;
      setShowing(false);
      resume();
      interstitial.load();
    };
    const unsubscribe = interstitial.addAdEventsListener(({ type }) => {
      if (type === AdEventType.LOADED) loadedAt.current = Date.now();
      else if (type === AdEventType.OPENED) {
        lastOpenedAt = Date.now();
        replaysSinceAd = 0;
      } else if (type === AdEventType.CLOSED || type === AdEventType.ERROR) finish();
    });
    interstitial.load();
    return () => {
      unsubscribe();
      interstitial.destroy();
      onDismiss.current = null;
      ad.current = null;
      loadedAt.current = 0;
    };
  }, [allowed, enabled, generation, unitId]);

  const replay = useCallback((start: () => void) => {
    if (onDismiss.current) return;
    const interstitial = ad.current;
    replaysSinceAd = Math.min(replayInterval, replaysSinceAd + 1);
    const now = Date.now();
    const expired = !!interstitial?.loaded && now - loadedAt.current >= maxAdAgeMs;
    if (expired) refresh(count => count + 1);
    if (!useAdConsent.getState().allowed || AppState.currentState !== 'active'
      || !interstitial?.loaded || expired
      || replaysSinceAd < replayInterval || now - lastOpenedAt < cooldownMs) {
      if (!interstitial?.loaded && useAdConsent.getState().allowed) interstitial?.load();
      start();
      return;
    }
    onDismiss.current = start;
    setShowing(true);
    interstitial.show().catch(() => {
      if (ad.current !== interstitial || !onDismiss.current) return;
      onDismiss.current = null;
      setShowing(false);
      start();
    });
  }, []);

  return { replay, showing };
}
