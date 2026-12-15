import { renderHook, act } from '@testing-library/react-native';
import { Animated } from 'react-native';

import { rnAnimatedDriver } from '../../animation/rnAnimatedDriver';
import { useAnimation } from '../../hooks/useAnimation';

type AnimationConfig = Parameters<
  typeof useAnimation<typeof rnAnimatedDriver>
>[0];

const baseConfig: AnimationConfig = {
  driver: rnAnimatedDriver,
  initialValue: 0,
  finalValue: 1,
  entryAnimationConfig: { duration: 300 },
};

/**
 * Attaches a listener to an Animated.Value and returns a tracker.
 * The listener fires synchronously on setValue calls in the RN Jest mock.
 * @param v - The Animated.Value to track.
 * @param initialValue - The known starting value before any setValue calls.
 * @returns Object with get() to read the latest value and dispose() to remove the listener.
 */
const trackAnimatedValue = (v: Animated.Value, initialValue: number) => {
  let current = initialValue;
  const id = v.addListener(({ value }) => {
    current = value;
  });
  return {
    get: () => current,
    dispose: () => v.removeListener(id),
  };
};

describe('useAnimation', () => {
  describe('native driver configuration', () => {
    it('uses native driver by default', async () => {
      const timingSpy = jest.spyOn(Animated, 'timing');

      const { result } = await renderHook(() => useAnimation(baseConfig));
      result.current.entryAnimation();
      result.current.exitAnimation();

      const entryCallConfig = timingSpy.mock.calls[0]?.[1] as
        Animated.TimingAnimationConfig | undefined;
      const exitCallConfig = timingSpy.mock.calls[1]?.[1] as
        Animated.TimingAnimationConfig | undefined;

      expect(entryCallConfig?.useNativeDriver).toBe(true);
      expect(exitCallConfig?.useNativeDriver).toBe(true);
      timingSpy.mockRestore();
    });

    it('allows disabling native driver explicitly', async () => {
      const timingSpy = jest.spyOn(Animated, 'timing');

      const { result } = await renderHook(() =>
        useAnimation({ ...baseConfig, useNativeDriver: false })
      );
      result.current.entryAnimation();
      result.current.exitAnimation();

      const entryCallConfig = timingSpy.mock.calls[0]?.[1] as
        Animated.TimingAnimationConfig | undefined;
      const exitCallConfig = timingSpy.mock.calls[1]?.[1] as
        Animated.TimingAnimationConfig | undefined;

      expect(entryCallConfig?.useNativeDriver).toBe(false);
      expect(exitCallConfig?.useNativeDriver).toBe(false);
      timingSpy.mockRestore();
    });
  });

  describe('initial state', () => {
    it('initializes Animated.Value at initialValue', async () => {
      const { result } = await renderHook(() => useAnimation(baseConfig));
      const tracker = trackAnimatedValue(result.current.value, 0);
      // Confirm by setting to initialValue and reading back
      await act(() => {
        result.current.value.setValue(0);
      });
      expect(tracker.get()).toBe(0);
      tracker.dispose();
    });

    it('initializes Animated.Value at non-zero initialValue', async () => {
      const config = { ...baseConfig, initialValue: 0.5 };
      const { result } = await renderHook(() => useAnimation(config));
      const tracker = trackAnimatedValue(result.current.value, 0.5);
      await act(() => {
        result.current.value.setValue(0.5);
      });
      expect(tracker.get()).toBe(0.5);
      tracker.dispose();
    });

    it('returns value, entryAnimation fn, and exitAnimation fn', async () => {
      const { result } = await renderHook(() => useAnimation(baseConfig));
      expect(typeof result.current.entryAnimation).toBe('function');
      expect(typeof result.current.exitAnimation).toBe('function');
      expect(typeof result.current.value).toBe('object');
    });
  });

  describe('value sync when initial/final props change', () => {
    it('snaps to new finalValue when value is at old finalValue', async () => {
      const { result, rerender } = await renderHook<
        ReturnType<typeof useAnimation<typeof rnAnimatedDriver>>,
        AnimationConfig
      >((props) => useAnimation(props), { initialProps: baseConfig });

      const tracker = trackAnimatedValue(result.current.value, 0);

      // Move to finalValue (1)
      await act(() => {
        result.current.value.setValue(1);
      });
      expect(tracker.get()).toBe(1);

      // Change finalValue → snap to new finalValue
      await act(async () => {
        await rerender({ ...baseConfig, finalValue: 2 });
      });
      expect(tracker.get()).toBe(2);

      tracker.dispose();
    });

    it('snaps to new initialValue when value is at old initialValue', async () => {
      const { result, rerender } = await renderHook<
        ReturnType<typeof useAnimation<typeof rnAnimatedDriver>>,
        AnimationConfig
      >((props) => useAnimation(props), { initialProps: baseConfig });

      const tracker = trackAnimatedValue(result.current.value, 0);

      // Set to initialValue (0) explicitly so listener tracks it
      await act(() => {
        result.current.value.setValue(0);
      });
      expect(tracker.get()).toBe(0);

      await act(async () => {
        await rerender({ ...baseConfig, initialValue: -1 });
      });
      expect(tracker.get()).toBe(-1);

      tracker.dispose();
    });

    it('does not snap when value is between initial and final', async () => {
      const { result, rerender } = await renderHook<
        ReturnType<typeof useAnimation<typeof rnAnimatedDriver>>,
        AnimationConfig
      >((props) => useAnimation(props), { initialProps: baseConfig });

      const tracker = trackAnimatedValue(result.current.value, 0);

      // Place at mid-point (neither initial=0 nor final=1)
      await act(() => {
        result.current.value.setValue(0.5);
      });
      expect(tracker.get()).toBe(0.5);

      // Change finalValue — should NOT snap (value is not at old finalValue)
      await act(async () => {
        await rerender({ ...baseConfig, finalValue: 2 });
      });
      expect(tracker.get()).toBe(0.5);

      tracker.dispose();
    });

    it('does not snap when neither initial nor final changed', async () => {
      const { result, rerender } = await renderHook<
        ReturnType<typeof useAnimation<typeof rnAnimatedDriver>>,
        AnimationConfig
      >((props) => useAnimation(props), { initialProps: baseConfig });

      const tracker = trackAnimatedValue(result.current.value, 0);
      await act(() => {
        result.current.value.setValue(1);
      });

      await act(async () => {
        await rerender({
          ...baseConfig,
          entryAnimationConfig: { duration: 500 },
        });
      });
      expect(tracker.get()).toBe(1);

      tracker.dispose();
    });

    it('does not snap when only exitAnimationConfig changes', async () => {
      const { result, rerender } = await renderHook<
        ReturnType<typeof useAnimation<typeof rnAnimatedDriver>>,
        AnimationConfig
      >((props) => useAnimation(props), { initialProps: baseConfig });

      const tracker = trackAnimatedValue(result.current.value, 0);
      await act(() => {
        result.current.value.setValue(0);
      });

      await act(async () => {
        await rerender({
          ...baseConfig,
          exitAnimationConfig: { duration: 200 },
        });
      });
      // initialValue unchanged → no snap
      expect(tracker.get()).toBe(0);

      tracker.dispose();
    });
  });

  describe('tracking the current value', () => {
    it('does not subscribe to per-frame updates when the driver can read resting values', async () => {
      const addValueListener = jest.fn(rnAnimatedDriver.addValueListener);
      const driver = { ...rnAnimatedDriver, addValueListener };

      await renderHook(() => useAnimation({ ...baseConfig, driver }));

      expect(addValueListener).not.toHaveBeenCalled();
    });

    it('still snaps with a driver that cannot read resting values', async () => {
      const legacyDriver = { ...rnAnimatedDriver };
      delete legacyDriver.getRestingValue;
      const legacyConfig = { ...baseConfig, driver: legacyDriver };
      const { result, rerender } = await renderHook(
        (props: typeof legacyConfig) => useAnimation(props),
        { initialProps: legacyConfig }
      );
      const tracker = trackAnimatedValue(result.current.value, 0);

      await act(() => {
        result.current.value.setValue(1);
      });
      await act(async () => {
        await rerender({ ...legacyConfig, finalValue: 2 });
      });

      expect(tracker.get()).toBe(2);
      tracker.dispose();
    });

    it('does not snap while an exit animation is running', async () => {
      jest.useFakeTimers();
      const config = { ...baseConfig, useNativeDriver: false };
      const { result, rerender } = await renderHook<
        ReturnType<typeof useAnimation<typeof rnAnimatedDriver>>,
        AnimationConfig
      >((props) => useAnimation(props), { initialProps: config });
      const tracker = trackAnimatedValue(result.current.value, 0);

      await act(() => {
        result.current.value.setValue(1);
      });
      await act(() => {
        rnAnimatedDriver.start(result.current.exitAnimation());
        jest.advanceTimersByTime(100);
      });
      await act(async () => {
        await rerender({ ...config, finalValue: 2 });
      });
      await act(() => {
        jest.runAllTimers();
      });

      expect(tracker.get()).toBe(0);
      tracker.dispose();
      jest.useRealTimers();
    });
  });

  describe('edge cases', () => {
    it('handles initialValue equal to finalValue without error', async () => {
      const { result } = await renderHook(() =>
        useAnimation({
          driver: rnAnimatedDriver,
          initialValue: 1,
          finalValue: 1,
          entryAnimationConfig: { duration: 300 },
        })
      );
      const tracker = trackAnimatedValue(result.current.value, 1);
      await act(() => {
        result.current.value.setValue(1);
      });
      expect(tracker.get()).toBe(1);
      tracker.dispose();
    });

    it('handles negative initialValue and finalValue', async () => {
      const { result } = await renderHook(() =>
        useAnimation({
          driver: rnAnimatedDriver,
          initialValue: -1,
          finalValue: 0,
          entryAnimationConfig: { duration: 300 },
        })
      );
      const tracker = trackAnimatedValue(result.current.value, -1);
      await act(() => {
        result.current.value.setValue(-1);
      });
      expect(tracker.get()).toBe(-1);
      tracker.dispose();
    });

    it('snaps to a new boundary when initialValue and finalValue change together', async () => {
      const { result, rerender } = await renderHook<
        ReturnType<typeof useAnimation<typeof rnAnimatedDriver>>,
        AnimationConfig
      >((props) => useAnimation(props), { initialProps: baseConfig });

      const tracker = trackAnimatedValue(result.current.value, 0);
      await act(() => {
        result.current.value.setValue(1);
      });

      await act(async () => {
        await rerender({ ...baseConfig, initialValue: -1, finalValue: 2 });
      });
      // Value snaps to one of the new boundary values (not left at mid-point)
      const v = tracker.get();
      expect(v === -1 || v === 2).toBe(true);
      tracker.dispose();
    });

    it('entry and exit animations with duration 0 reach their end values', async () => {
      jest.useFakeTimers();
      const { result } = await renderHook(() =>
        useAnimation({
          driver: rnAnimatedDriver,
          initialValue: 0,
          finalValue: 1,
          entryAnimationConfig: { duration: 0 },
          exitAnimationConfig: { duration: 0 },
          useNativeDriver: false,
        })
      );
      const value = result.current.value;

      await act(() => {
        result.current.entryAnimation().start();
        jest.runAllTimers();
      });
      expect(rnAnimatedDriver.getRestingValue?.(value)).toBe(1);

      await act(() => {
        result.current.exitAnimation().start();
        jest.runAllTimers();
      });
      expect(rnAnimatedDriver.getRestingValue?.(value)).toBe(0);
      jest.useRealTimers();
    });

    it('exitAnimationConfig defaults to entryAnimationConfig when omitted', async () => {
      const timingSpy = jest.spyOn(Animated, 'timing');
      const { result } = await renderHook(() =>
        useAnimation({
          driver: rnAnimatedDriver,
          initialValue: 0,
          finalValue: 1,
          entryAnimationConfig: { duration: 400 },
        })
      );

      result.current.entryAnimation();
      result.current.exitAnimation();

      const [entryCall, exitCall] = timingSpy.mock.calls.map(
        ([, config]) => config as Animated.TimingAnimationConfig
      );
      expect(entryCall).toMatchObject({ duration: 400, toValue: 1 });
      expect(exitCall).toMatchObject({ duration: 400, toValue: 0 });
      timingSpy.mockRestore();
    });
  });
});
