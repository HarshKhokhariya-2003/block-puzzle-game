import { Platform } from 'react-native';
import { create } from 'zustand';
import mobileAds, { AdsConsent, AdsConsentPrivacyOptionsRequirementStatus, TestIds } from 'react-native-google-mobile-ads';
import appConfig from '../../../app.json';

const androidPublisher = /^(ca-app-pub-\d{16})~\d{10}$/.exec(
  appConfig['react-native-google-mobile-ads'].android_app_id,
)?.[1];

type Format = keyof typeof appConfig.androidAdUnits;
const testUnits = { banner: TestIds.BANNER, interstitial: TestIds.INTERSTITIAL, rewarded: TestIds.REWARDED };

export function adUnit(format: Format): string | null {
  if (__DEV__) return testUnits[format] || null;
  if (Platform.OS !== 'android' || !androidPublisher || androidPublisher === 'ca-app-pub-3940256099942544') return null;
  const id = appConfig.androidAdUnits[format];
  return /^ca-app-pub-\d{16}\/\d{10}$/.test(id) && id.startsWith(`${androidPublisher}/`) ? id : null;
}

export const useAdConsent = create<{ allowed: boolean; privacyOptionsRequired: boolean }>(() => ({
  allowed: false,
  privacyOptionsRequired: false,
}));

export const adRequestOptions = { requestNonPersonalizedAdsOnly: true };
let initialization: Promise<unknown> | undefined;

async function applyConsent(info: Awaited<ReturnType<typeof AdsConsent.getConsentInfo>>) {
  const privacyOptionsRequired = info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
  useAdConsent.setState({ privacyOptionsRequired });
  if (info.canRequestAds) {
    initialization ??= mobileAds().initialize().catch(error => {
      initialization = undefined;
      throw error;
    });
    await initialization;
  }
  useAdConsent.setState({ allowed: info.canRequestAds });
}

let consentSetup: Promise<void> | undefined;
export function initializeAds() {
  if (!adUnit('banner') && !adUnit('interstitial') && !adUnit('rewarded')) return;
  consentSetup ??= AdsConsent.gatherConsent()
    .catch(() => AdsConsent.getConsentInfo())
    .then(applyConsent)
    .catch(() => { useAdConsent.setState({ allowed: false }); });
}

export async function showAdPrivacyOptions() {
  useAdConsent.setState({ allowed: false });
  try {
    await AdsConsent.showPrivacyOptionsForm();
  } finally {
    await applyConsent(await AdsConsent.getConsentInfo());
  }
}
