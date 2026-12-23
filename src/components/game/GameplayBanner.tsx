import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { adRequestOptions, adUnit, useAdConsent } from '../../services/ads/adMob';

export const GAMEPLAY_BANNER_WIDTH = 320;
export const GAMEPLAY_BANNER_HEIGHT = 50;
export const GAMEPLAY_BANNER_BOTTOM_GAP = 6;
export const GAMEPLAY_BANNER_TRAY_GAP = 24;

export function GameplayBanner({ bottom }: { bottom: number }) {
  const allowed = useAdConsent(state => state.allowed);
  const [failed, setFailed] = useState(false);
  const unitId = adUnit('banner');
  if (!unitId || !allowed || failed) return null;

  return (
    <View pointerEvents="box-none" style={[styles.footer, { bottom }]}>
      <BannerAd unitId={unitId} size={BannerAdSize.BANNER}
        requestOptions={adRequestOptions}
        onAdFailedToLoad={() => setFailed(true)} />
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
