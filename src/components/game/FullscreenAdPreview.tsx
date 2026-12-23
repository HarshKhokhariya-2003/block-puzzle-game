import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { AdEventType, InterstitialAd, RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';
import { adRequestOptions, useAdConsent } from '../../services/ads/adMob';
import { PrimaryButton } from '../common/PrimaryButton';
import { colors } from '../../theme';

export function FullscreenAdPreview({ format }: { format: 'rewarded' | 'interstitial' }) {
  const allowed = useAdConsent(state => state.allowed);
  const [ad, setAd] = useState<RewardedAd | InterstitialAd | null>(null);
  const [status, setStatus] = useState('Checking ad availability…');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!__DEV__ || !allowed) return;
    const testAd = format === 'rewarded'
      ? RewardedAd.createForAdRequest(TestIds.REWARDED, adRequestOptions)
      : InterstitialAd.createForAdRequest(TestIds.INTERSTITIAL, adRequestOptions);
    let earned = false;
    const onEvent = ({ type }: { type: AdEventType | RewardedAdEventType }) => {
      switch (type) {
        case RewardedAdEventType.LOADED:
        case AdEventType.LOADED:
          setReady(true);
          setStatus('Test ad ready.');
          break;
        case AdEventType.OPENED:
          earned = false;
          setStatus('Test ad opened.');
          break;
        case RewardedAdEventType.EARNED_REWARD:
          earned = true;
          setStatus('Test reward received.');
          break;
        case AdEventType.CLOSED:
          setStatus(format === 'interstitial' ? 'Test interstitial closed.'
            : earned ? 'Test reward received.' : 'Closed before a test reward was received.');
          break;
        case AdEventType.ERROR:
          setReady(false);
          setStatus('The test ad could not load or display.');
          break;
      }
    };
    const unsubscribe = testAd instanceof InterstitialAd
      ? testAd.addAdEventsListener<AdEventType>(onEvent)
      : testAd.addAdEventsListener<AdEventType | RewardedAdEventType>(onEvent);
    setAd(testAd);
    setReady(false);
    setStatus('Loading test ad…');
    testAd.load();
    return () => {
      unsubscribe();
      testAd.destroy();
    };
  }, [allowed, format]);

  const show = () => {
    if (!allowed || !ad?.loaded) return;
    setReady(false);
    ad.show().catch(() => setStatus('The test ad could not display.'));
  };

  return (
    <>
      <Text accessibilityLiveRegion="polite" style={styles.status}>{allowed ? status : 'Ad requests are unavailable.'}</Text>
      <PrimaryButton label={`Show ${format} test ad`} onPress={show} disabled={!allowed || !ready} />
      {allowed && ad && !ready && <PrimaryButton label="Load another test ad" variant="secondary" onPress={() => ad.load()} />}
    </>
  );
}

const styles = StyleSheet.create({
  status: { color: colors.textPrimary, textAlign: 'center' },
});
