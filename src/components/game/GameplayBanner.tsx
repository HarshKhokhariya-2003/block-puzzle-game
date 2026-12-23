import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { prepareTestAds } from '../../services/ads/testAds';

export const GAMEPLAY_BANNER_WIDTH = 320;
export const GAMEPLAY_BANNER_HEIGHT = 50;
export const GAMEPLAY_BANNER_BOTTOM_GAP = 6;
export const GAMEPLAY_BANNER_TRAY_GAP = 24;

export function GameplayBanner({ bottom }: { bottom: number }) {
  const [allowed, setAllowed] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    prepareTestAds().then(ready => { if (active) setAllowed(ready); });
    return () => { active = false; };
  }, []);
  if (!__DEV__ || !allowed || failed) return null;

  return (
    <View pointerEvents="box-none" style={[styles.footer, { bottom }]}>
      <BannerAd unitId={TestIds.BANNER} size={BannerAdSize.BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
        onAdFailedToLoad={() => setFailed(true)} />
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
