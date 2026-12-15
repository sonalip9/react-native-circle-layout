import { act, renderHook } from '@testing-library/react-native';

import { rnAnimatedDriver } from '../../animation/rnAnimatedDriver';
import { CircleLayoutContext } from '../../CircleLayoutContext';
import { useCombinedAnimation } from '../../hooks/useCombinedAnimation';
import {
  AnimationCombinationType,
  AnimationType,
  type CircleLayoutContextType,
} from '../../types';

const makeWrapper =
  (ctx: CircleLayoutContextType) =>
  ({ children }: { children: React.ReactNode }) => (
    <CircleLayoutContext value={ctx}>{children}</CircleLayoutContext>
  );

/**
 * The real driver with the JS animation loop. The native driver never
 * updates a value's JS side in tests, so its values could not be read.
 */
const jsDriver: typeof rnAnimatedDriver = {
  ...rnAnimatedDriver,
  timing: (value, toValue, config) =>
    rnAnimatedDriver.timing(value, toValue, config, false),
};

const read = (value: unknown): number =>
  typeof value === 'number'
    ? value
    : (value as { __getValue: () => number }).__getValue();

type HookResult = { current: ReturnType<typeof useCombinedAnimation> };

const hide = async (result: HookResult) => {
  await act(() => {
    result.current.hideComponent();
  });
  await act(() => {
    jest.runAllTimers();
  });
};

const show = async (result: HookResult) => {
  await act(() => {
    result.current.showComponent();
  });
  await act(() => {
    jest.runAllTimers();
  });
};

const baseContext: CircleLayoutContextType = {
  totalParts: 3,
  radius: 100,
  startAngle: 0,
  sectorAngles: Array(3).fill((2 * Math.PI) / 3),
  componentAngles: [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3],
  animationDriver: rnAnimatedDriver,
};

describe('useCombinedAnimation', () => {
  describe('without animation props', () => {
    it('returns static radius from context when no LINEAR config', async () => {
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 0, radians: 0 }),
        { wrapper: makeWrapper(baseContext) }
      );
      expect(result.current.radiusValue).toBe(100);
    });

    it('returns static radians prop when no CIRCULAR config', async () => {
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 1, radians: Math.PI / 2 }),
        { wrapper: makeWrapper(baseContext) }
      );
      expect(result.current.radiansValue).toBe(Math.PI / 2);
    });

    it('returns opacity 1 when no OPACITY config', async () => {
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 0, radians: 0 }),
        { wrapper: makeWrapper(baseContext) }
      );
      expect(result.current.opacityValue).toBe(1);
    });

    it('exposes showComponent and hideComponent functions', async () => {
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 0, radians: 0 }),
        { wrapper: makeWrapper(baseContext) }
      );
      expect(typeof result.current.showComponent).toBe('function');
      expect(typeof result.current.hideComponent).toBe('function');
    });

    it('hideComponent and showComponent switch opacity at once without animationProps', async () => {
      jest.useFakeTimers();
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 0, radians: 0 }),
        { wrapper: makeWrapper(baseContext) }
      );

      await act(() => {
        result.current.hideComponent();
      });
      expect(result.current.opacityValue).toBe(0);
      expect(result.current.radiusValue).toBe(100);

      await act(() => {
        result.current.showComponent();
      });
      expect(result.current.opacityValue).toBe(1);
      jest.useRealTimers();
    });
  });

  describe('with opacity animation config', () => {
    const ctxWithOpacity: CircleLayoutContextType = {
      ...baseContext,
      animationProps: {
        animationConfigs: {
          [AnimationType.OPACITY]: { duration: 300 },
        },
        animationCombinationType: AnimationCombinationType.PARALLEL,
      },
    };

    it('returns Animated.Value for opacity when OPACITY config provided', async () => {
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 0, radians: 0 }),
        { wrapper: makeWrapper(ctxWithOpacity) }
      );
      // opacityValue should be an Animated value (object), not a plain number
      expect(typeof result.current.opacityValue).toBe('object');
    });

    it('hideComponent fades opacity to 0 and showComponent fades it back to 1', async () => {
      jest.useFakeTimers();
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 0, radians: 0 }),
        {
          wrapper: makeWrapper({
            ...ctxWithOpacity,
            animationDriver: jsDriver,
          }),
        }
      );

      await hide(result);
      expect(read(result.current.opacityValue)).toBe(0);

      await act(() => {
        result.current.showComponent();
      });
      await act(() => {
        jest.advanceTimersByTime(150);
      });
      expect(read(result.current.opacityValue)).toBeGreaterThan(0);
      expect(read(result.current.opacityValue)).toBeLessThan(1);

      await act(() => {
        jest.runAllTimers();
      });
      expect(read(result.current.opacityValue)).toBe(1);
      jest.useRealTimers();
    });
  });

  describe('with linear animation config', () => {
    const ctxWithLinear: CircleLayoutContextType = {
      ...baseContext,
      animationProps: {
        animationConfigs: {
          [AnimationType.LINEAR]: { duration: 300 },
        },
        animationCombinationType: AnimationCombinationType.PARALLEL,
      },
    };

    it('returns Animated.Value for radius when LINEAR config provided', async () => {
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 0, radians: 0 }),
        { wrapper: makeWrapper(ctxWithLinear) }
      );
      expect(typeof result.current.radiusValue).toBe('object');
    });
  });

  describe.each([AnimationType.LINEAR, AnimationType.CIRCULAR])(
    'visibility when only %s is set',
    (type) => {
      const ctx: CircleLayoutContextType = {
        ...baseContext,
        animationProps: {
          animationConfigs: { [type]: { duration: 300 } },
          animationCombinationType: AnimationCombinationType.PARALLEL,
        },
      };

      beforeEach(() => {
        jest.useFakeTimers();
      });

      afterEach(() => {
        jest.useRealTimers();
      });

      it('shows the component as soon as the entry starts', async () => {
        const { result } = await renderHook(
          () => useCombinedAnimation({ index: 0, radians: Math.PI }),
          { wrapper: makeWrapper(ctx) }
        );
        await act(() => {
          result.current.hideComponent();
        });
        await act(() => {
          jest.runAllTimers();
        });
        expect(result.current.opacityValue).toBe(0);

        await act(() => {
          result.current.showComponent();
        });

        expect(result.current.opacityValue).toBe(1);
      });

      it('stays shown when a show interrupts a hide', async () => {
        const { result } = await renderHook(
          () => useCombinedAnimation({ index: 0, radians: Math.PI }),
          { wrapper: makeWrapper(ctx) }
        );
        await act(() => {
          result.current.hideComponent();
        });
        await act(() => {
          result.current.showComponent();
        });
        await act(() => {
          jest.runAllTimers();
        });

        expect(result.current.opacityValue).toBe(1);
      });
    }
  );

  describe('with circular animation config', () => {
    const ctxWithCircular: CircleLayoutContextType = {
      ...baseContext,
      animationProps: {
        animationConfigs: {
          [AnimationType.CIRCULAR]: { duration: 300 },
        },
        animationCombinationType: AnimationCombinationType.PARALLEL,
      },
    };

    it('returns Animated.Value for radians when CIRCULAR config provided', async () => {
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 0, radians: Math.PI }),
        { wrapper: makeWrapper(ctxWithCircular) }
      );
      expect(typeof result.current.radiansValue).toBe('object');
    });
  });

  describe('with sequence combination type', () => {
    const ctxWithSequence: CircleLayoutContextType = {
      ...baseContext,
      animationProps: {
        animationConfigs: {
          [AnimationType.OPACITY]: { duration: 200 },
        },
        animationCombinationType: AnimationCombinationType.SEQUENCE,
        animationGap: 50,
      },
    };

    it('waits index × animationGap before a component starts to show', async () => {
      jest.useFakeTimers();
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 2, radians: 0 }),
        {
          wrapper: makeWrapper({
            ...ctxWithSequence,
            animationDriver: jsDriver,
          }),
        }
      );
      await hide(result);

      await act(() => {
        result.current.showComponent();
      });
      await act(() => {
        jest.advanceTimersByTime(2 * 50);
      });
      expect(read(result.current.opacityValue)).toBe(0);

      await act(() => {
        jest.advanceTimersByTime(100);
      });
      expect(read(result.current.opacityValue)).toBeGreaterThan(0);

      await act(() => {
        jest.runAllTimers();
      });
      expect(read(result.current.opacityValue)).toBe(1);
      jest.useRealTimers();
    });
  });

  describe('edge cases', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('treats empty animationConfigs like no animationProps', async () => {
      const ctx: CircleLayoutContextType = {
        ...baseContext,
        animationProps: {
          animationConfigs: {},
          animationCombinationType: AnimationCombinationType.PARALLEL,
        },
      };
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 0, radians: 0 }),
        { wrapper: makeWrapper(ctx) }
      );

      await act(() => {
        result.current.hideComponent();
      });
      expect(result.current.opacityValue).toBe(0);
      await act(() => {
        result.current.showComponent();
      });
      expect(result.current.opacityValue).toBe(1);
    });

    it('animates radians past 2π to the full angle with CIRCULAR', async () => {
      const ctx: CircleLayoutContextType = {
        ...baseContext,
        animationDriver: jsDriver,
        animationProps: {
          animationConfigs: {
            [AnimationType.CIRCULAR]: { duration: 300 },
          },
          animationCombinationType: AnimationCombinationType.PARALLEL,
        },
      };
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 0, radians: 3 * Math.PI }),
        { wrapper: makeWrapper(ctx) }
      );

      await hide(result);
      await show(result);

      expect(read(result.current.radiansValue)).toBeCloseTo(3 * Math.PI);
    });

    it('starts at once in SEQUENCE when animationGap is 0', async () => {
      const ctx: CircleLayoutContextType = {
        ...baseContext,
        animationDriver: jsDriver,
        animationProps: {
          animationConfigs: {
            [AnimationType.OPACITY]: { duration: 300 },
          },
          animationCombinationType: AnimationCombinationType.SEQUENCE,
          animationGap: 0,
        },
      };
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 5, radians: 0 }),
        { wrapper: makeWrapper(ctx) }
      );
      await hide(result);

      await act(() => {
        result.current.showComponent();
      });
      await act(() => {
        jest.advanceTimersByTime(150);
      });

      expect(read(result.current.opacityValue)).toBeGreaterThan(0);
    });

    it('delays a large index by index × animationGap in SEQUENCE', async () => {
      const ctx: CircleLayoutContextType = {
        ...baseContext,
        animationDriver: jsDriver,
        animationProps: {
          animationConfigs: {
            [AnimationType.OPACITY]: { duration: 100 },
          },
          animationCombinationType: AnimationCombinationType.SEQUENCE,
          animationGap: 50,
        },
      };
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 999, radians: 0 }),
        { wrapper: makeWrapper(ctx) }
      );
      await hide(result);

      await act(() => {
        result.current.showComponent();
      });
      await act(() => {
        jest.advanceTimersByTime(999 * 50 - 50);
      });
      expect(read(result.current.opacityValue)).toBe(0);

      await act(() => {
        jest.runAllTimers();
      });
      expect(read(result.current.opacityValue)).toBe(1);
    });

    it('returns static values when no animationProps provided with non-zero radians', async () => {
      const { result } = await renderHook(
        () => useCombinedAnimation({ index: 2, radians: Math.PI }),
        { wrapper: makeWrapper(baseContext) }
      );
      expect(result.current.radiusValue).toBe(100);
      expect(result.current.radiansValue).toBe(Math.PI);
      expect(result.current.opacityValue).toBe(1);
    });
  });
});
