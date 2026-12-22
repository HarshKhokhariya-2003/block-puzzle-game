import { useEffect, useState } from 'react';
import { cancelAnimation, Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** The caller keys the component by its committed move. Cleanup cancels a superseded run. */
export function useVisualProgress(duration: number, motion: boolean) {
  const progress = useSharedValue(motion ? 0 : 0.38);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    if (finished) return;
    let active = true;
    const finish = () => { if (active) setFinished(true); };
    if (motion) {
      progress.value = withTiming(1, { duration, easing: Easing.linear }, completed => {
        'worklet';
        if (completed) scheduleOnRN(finish);
      });
    } else {
      progress.value = 0.38;
    }
    // The timeout also releases the overlay if the UI thread was suspended mid-animation.
    const timeout = setTimeout(finish, duration + (motion ? 35 : 0));
    return () => {
      active = false;
      clearTimeout(timeout);
      cancelAnimation(progress);
    };
  }, [duration, finished, motion, progress]);
  return { progress, finished };
}
