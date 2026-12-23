import mobileAds, { AdsConsent } from 'react-native-google-mobile-ads';

let setup: Promise<boolean> | undefined;

export function prepareTestAds(): Promise<boolean> {
  if (!__DEV__) return Promise.resolve(false);
  setup ??= (async () => {
    const consent = await AdsConsent.gatherConsent();
    if (!consent.canRequestAds) return false;
    await mobileAds().initialize();
    return true;
  })().catch(() => false).finally(() => { setup = undefined; });
  return setup;
}
