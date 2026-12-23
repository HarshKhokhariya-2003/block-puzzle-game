import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import mobileAds, { AdEventType, AdsConsent, RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';
import { PrimaryButton } from '../common/PrimaryButton';
import { colors } from '../../theme';

export function RewardedAdPreview() {
  const [ad, setAd] = useState<RewardedAd | null>(null);
  const [status, setStatus] = useState('Checking ad availability…');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    const prepare = async () => {
      const consent = await AdsConsent.gatherConsent();
      if (!active) return;
      if (!consent.canRequestAds) {
        setStatus('Ad requests are unavailable for the current privacy settings.');
        return;
      }
      await mobileAds().initialize();
      if (!active) return;
      const rewarded = RewardedAd.createForAdRequest(TestIds.REWARDED, { requestNonPersonalizedAdsOnly: true });
      let earned = false;
      unsubscribe = rewarded.addAdEventsListener(({ type }) => {
        if (!active) return;
        switch (type) {
          case RewardedAdEventType.LOADED:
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
            setStatus(earned ? 'Test reward received.' : 'Closed before a test reward was received.');
            break;
          case AdEventType.ERROR:
            setReady(false);
            setStatus('The test ad could not load or display.');
            break;
        }
      });
      setAd(rewarded);
      setStatus('Loading test ad…');
      rewarded.load();
    };
    prepare().catch(() => {
      if (active) setStatus('Ad setup could not finish. Reopen this preview to retry.');
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const show = () => {
    if (!ad?.loaded) return;
    setReady(false);
    ad.show().catch(() => setStatus('The test ad could not display.'));
  };

  return (
    <>
      <Text accessibilityLiveRegion="polite" style={styles.status}>{status}</Text>
      <PrimaryButton label="Show rewarded test ad" onPress={show} disabled={!ready} />
      {ad && !ready && <PrimaryButton label="Load another test ad" variant="secondary" onPress={() => ad.load()} />}
    </>
  );
}

const styles = StyleSheet.create({
  status: { color: colors.textPrimary, textAlign: 'center' },
});
