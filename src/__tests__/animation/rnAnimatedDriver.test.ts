import { Animated, Text } from 'react-native';

import { rnAnimatedDriver } from '../../animation/rnAnimatedDriver';

describe('rnAnimatedDriver', () => {
  describe('createValue / setValue / addValueListener', () => {
    it('creates an Animated.Value at the given initial value', () => {
      const value = rnAnimatedDriver.createValue(5);
      expect(value).toBeInstanceOf(Animated.Value);
      // @ts-expect-error -- reaching into RN internals to assert the seeded value
      expect(value._value).toBe(5);
    });

    it('setValue updates the current value, observed via addValueListener', () => {
      const value = rnAnimatedDriver.createValue(0);
      let current = -1;
      const unsubscribe = rnAnimatedDriver.addValueListener(value, (v) => {
        current = v;
      });

      rnAnimatedDriver.setValue(value, 42);

      expect(current).toBe(42);
      unsubscribe();
    });

    it('addValueListener returns a function that stops further notifications', () => {
      const value = rnAnimatedDriver.createValue(0);
      let callCount = 0;
      const unsubscribe = rnAnimatedDriver.addValueListener(value, () => {
        callCount += 1;
      });

      rnAnimatedDriver.setValue(value, 1);
      unsubscribe();
      rnAnimatedDriver.setValue(value, 2);

      expect(callCount).toBe(1);
    });
  });

  describe('getRestingValue', () => {
    it('reads the current number when no animation is running', () => {
      const value = rnAnimatedDriver.createValue(3);
      rnAnimatedDriver.setValue(value, 5);

      expect(rnAnimatedDriver.getRestingValue?.(value)).toBe(5);
    });

    it('returns undefined while an animation is running, then the end value', () => {
      jest.useFakeTimers();
      const value = rnAnimatedDriver.createValue(0);
      rnAnimatedDriver.start(
        rnAnimatedDriver.timing(value, 1, { duration: 300 }, false)
      );

      expect(rnAnimatedDriver.getRestingValue?.(value)).toBeUndefined();

      jest.runAllTimers();
      expect(rnAnimatedDriver.getRestingValue?.(value)).toBe(1);
      jest.useRealTimers();
    });
  });

  describe('stopAnimation', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('stops a running timing where it is, without reaching toValue', () => {
      const value = rnAnimatedDriver.createValue(0);
      const onComplete = jest.fn();
      rnAnimatedDriver.start(
        rnAnimatedDriver.timing(value, 100, { duration: 300 }, false),
        onComplete
      );
      jest.advanceTimersByTime(100);

      rnAnimatedDriver.stopAnimation?.(value);
      const stoppedAt = rnAnimatedDriver.getRestingValue?.(value);
      jest.runAllTimers();

      expect(stoppedAt).toBeGreaterThan(0);
      expect(stoppedAt).toBeLessThan(100);
      expect(rnAnimatedDriver.getRestingValue?.(value)).toBe(stoppedAt);
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it('does nothing to a value that is not animating', () => {
      const value = rnAnimatedDriver.createValue(7);

      rnAnimatedDriver.stopAnimation?.(value);

      expect(rnAnimatedDriver.getRestingValue?.(value)).toBe(7);
    });
  });

  describe('timing / sequence / parallel / delay / start', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    const run = (animation: ReturnType<typeof rnAnimatedDriver.delay>) => {
      const onComplete = jest.fn();
      rnAnimatedDriver.start(animation, onComplete);
      jest.runAllTimers();
      return onComplete;
    };

    it('timing moves the value to toValue and calls onComplete as finished', () => {
      const value = rnAnimatedDriver.createValue(0);

      const onComplete = run(
        rnAnimatedDriver.timing(value, 1, { duration: 300 }, false)
      );

      expect(rnAnimatedDriver.getRestingValue?.(value)).toBe(1);
      expect(onComplete).toHaveBeenCalledWith({ finished: true });
    });

    it('timing uses the native driver unless told otherwise', () => {
      const timingSpy = jest.spyOn(Animated, 'timing');
      const value = rnAnimatedDriver.createValue(0);

      rnAnimatedDriver.timing(value, 1, { duration: 300 });
      rnAnimatedDriver.timing(value, 1, { duration: 300 }, false);

      expect(timingSpy.mock.calls.map(([, config]) => config)).toEqual([
        { useNativeDriver: true, toValue: 1, duration: 300 },
        { useNativeDriver: false, toValue: 1, duration: 300 },
      ]);
      timingSpy.mockRestore();
    });

    it('sequence runs its animations in order, so the last one wins', () => {
      const value = rnAnimatedDriver.createValue(0);

      run(
        rnAnimatedDriver.sequence([
          rnAnimatedDriver.timing(value, 1, { duration: 100 }, false),
          rnAnimatedDriver.timing(value, 0.25, { duration: 100 }, false),
        ])
      );

      expect(rnAnimatedDriver.getRestingValue?.(value)).toBe(0.25);
    });

    it('parallel runs every animation to its own end value', () => {
      const a = rnAnimatedDriver.createValue(0);
      const b = rnAnimatedDriver.createValue(0);

      run(
        rnAnimatedDriver.parallel([
          rnAnimatedDriver.timing(a, 1, { duration: 100 }, false),
          rnAnimatedDriver.timing(b, 2, { duration: 300 }, false),
        ])
      );

      expect(rnAnimatedDriver.getRestingValue?.(a)).toBe(1);
      expect(rnAnimatedDriver.getRestingValue?.(b)).toBe(2);
    });

    it('delay completes only after its duration', () => {
      const onComplete = jest.fn();
      rnAnimatedDriver.start(rnAnimatedDriver.delay(200), onComplete);

      jest.advanceTimersByTime(100);
      expect(onComplete).not.toHaveBeenCalled();
      jest.runAllTimers();
      expect(onComplete).toHaveBeenCalledWith({ finished: true });
    });

    it('stop ends an animation early and reports it as not finished', () => {
      const value = rnAnimatedDriver.createValue(0);
      const animation = rnAnimatedDriver.timing(
        value,
        1,
        { duration: 300 },
        false
      );
      const onComplete = jest.fn();

      rnAnimatedDriver.start(animation, onComplete);
      animation.stop();

      expect(onComplete).toHaveBeenCalledWith({ finished: false });
      expect(rnAnimatedDriver.getRestingValue?.(value)).not.toBe(1);
    });
  });

  // `multiply`/`subtract`/`interpolate` produce derived nodes that only
  // receive live listener updates once attached to a rendered animated
  // component's child chain. In isolation we read the synchronously
  // computed value via the internal `__getValue` API (the same primitive
  // RN itself uses to read derived nodes outside of native rendering).
  const readDerivedValue = (node: unknown): number =>
    (node as { __getValue: () => number }).__getValue();

  describe('multiply / subtract', () => {
    it('multiply produces a derived node reflecting the product of its operands', () => {
      const a = rnAnimatedDriver.createValue(2);
      const b = rnAnimatedDriver.createValue(3);

      const result = rnAnimatedDriver.multiply(a, b);

      expect(readDerivedValue(result)).toBeCloseTo(6);
    });

    it('subtract produces a derived node reflecting the difference of its operands', () => {
      const a = rnAnimatedDriver.createValue(10);

      const result = rnAnimatedDriver.subtract(a, 3);

      expect(readDerivedValue(result)).toBeCloseTo(7);
    });
  });

  describe('interpolate', () => {
    it('samples the callback over the input range to produce a derived node', () => {
      const value = rnAnimatedDriver.createValue(1);
      const interpolated = rnAnimatedDriver.interpolate(
        value,
        (sample) => sample * 2,
        { startValue: 0, endValue: 1, totalIterations: 2 }
      );

      expect(readDerivedValue(interpolated)).toBeCloseTo(2);
    });
  });

  describe('isAnimatedValue', () => {
    it('returns true for an Animated.Value created by the driver', () => {
      expect(
        rnAnimatedDriver.isAnimatedValue(rnAnimatedDriver.createValue(0))
      ).toBe(true);
    });

    it('returns false for a plain number', () => {
      expect(rnAnimatedDriver.isAnimatedValue(0)).toBe(false);
    });
  });

  describe('createAnimatedComponent', () => {
    it('returns a component distinct from the original', () => {
      const AnimatedText = rnAnimatedDriver.createAnimatedComponent(Text);
      expect(AnimatedText).not.toBe(Text);
    });
  });
});
