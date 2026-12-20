import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import type { ReduceMotion } from '../types';

/**
 * The device's reduce-motion setting as last read, shared by every layout so
 * one mounted after the first read knows the setting on its first render,
 * instead of starting its entry animation before the async query answers.
 */
let lastKnownSystemSetting: boolean | undefined;

/**
 * Forgets the last read device setting. Only for tests, which each start
 * from a fresh setting.
 */
export const resetReduceMotionCache = () => {
  lastKnownSystemSetting = undefined;
};

/**
 * Tells whether animations should be skipped.
 * @param mode `'system'` follows the device's reduce-motion setting and keeps
 * following it as it changes; `'always'` and `'never'` ignore the device.
 * @returns `true` while animations should be skipped.
 */
export const useReduceMotion = (mode: ReduceMotion = 'system'): boolean => {
  const [systemSetting, setSystemSetting] = useState(
    () => lastKnownSystemSetting ?? false
  );

  useEffect(() => {
    if (mode !== 'system') return;
    let subscribed = true;
    const update = (enabled: boolean) => {
      lastKnownSystemSetting = enabled;
      if (subscribed) setSystemSetting(enabled);
    };

    AccessibilityInfo.isReduceMotionEnabled().then(update, () => {
      // Platforms that can't answer keep animations on.
    });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      update
    );

    return () => {
      subscribed = false;
      subscription.remove();
    };
  }, [mode]);

  if (mode === 'always') return true;
  if (mode === 'never') return false;
  return systemSetting;
};
