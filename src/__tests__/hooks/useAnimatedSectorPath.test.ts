import { renderHook, act } from '@testing-library/react-native';
import { Animated } from 'react-native';

import { rnAnimatedDriver } from '../../animation/rnAnimatedDriver';
import { useAnimatedSectorPath } from '../../hooks/useAnimatedSectorPath';
import { getSectorPath } from '../../utils/circle';

const center = { x: 50, y: 50 };
const startAngle = 0;

describe('useAnimatedSectorPath', () => {
  describe('static radius and endAngle', () => {
    it('returns the same path as getSectorPath', async () => {
      const { result } = await renderHook(() =>
        useAnimatedSectorPath({
          driver: rnAnimatedDriver,
          radius: 40,
          startAngle,
          endAngle: Math.PI / 2,
          center,
        })
      );

      expect(result.current).toBe(
        getSectorPath({ radius: 40, startAngle, endAngle: Math.PI / 2, center })
      );
    });
  });

  describe('only radius animated', () => {
    it('returns an animated interpolation node', async () => {
      jest.spyOn(console, 'warn').mockImplementation(() => {});
      const radius = new Animated.Value(40);
      const { result } = await renderHook(() =>
        useAnimatedSectorPath({
          driver: rnAnimatedDriver,
          radius,
          startAngle,
          endAngle: Math.PI / 2,
          center,
        })
      );

      expect(result.current?.constructor.name).toBe('AnimatedInterpolation');
      jest.restoreAllMocks();
    });

    it('warns when maxRadius is omitted, since the path would silently degrade', async () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const radius = new Animated.Value(40);

      await renderHook(() =>
        useAnimatedSectorPath({
          driver: rnAnimatedDriver,
          radius,
          startAngle,
          endAngle: Math.PI / 2,
          center,
        })
      );

      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('maxRadius')
      );
      warnSpy.mockRestore();
    });

    it('does not warn when maxRadius is provided', async () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const radius = new Animated.Value(40);

      await renderHook(() =>
        useAnimatedSectorPath({
          driver: rnAnimatedDriver,
          radius,
          startAngle,
          endAngle: Math.PI / 2,
          center,
          maxRadius: 150,
        })
      );

      expect(warnSpy).not.toHaveBeenCalled();
      warnSpy.mockRestore();
    });

    // `radius` carries real pixel values (e.g. an entry animation or a
    // selection-driven expand animation), not a 0-1 progress. Without
    // `maxRadius` telling the interpolation what domain to sample, the
    // node's value at any realistic radius falls outside the default [0,1]
    // domain and gets linearly extrapolated into a distorted path instead
    // of the true sector shape.
    it('produces the correct path once the radius exceeds 1, given maxRadius', async () => {
      const radius = new Animated.Value(150);
      const { result } = await renderHook(() =>
        useAnimatedSectorPath({
          driver: rnAnimatedDriver,
          radius,
          startAngle,
          endAngle: Math.PI / 2,
          center,
          maxRadius: 150,
        })
      );

      const readValue = (node: unknown): string =>
        (node as { __getValue: () => string }).__getValue();

      expect(readValue(result.current)).toBe(
        getSectorPath({
          radius: 150,
          startAngle,
          endAngle: Math.PI / 2,
          center,
        })
      );
    });
  });

  describe('only endAngle animated', () => {
    it('returns an animated interpolation node', async () => {
      const endAngle = new Animated.Value(0);
      const { result } = await renderHook(() =>
        useAnimatedSectorPath({
          driver: rnAnimatedDriver,
          radius: 40,
          startAngle,
          endAngle,
          center,
        })
      );

      expect(result.current?.constructor.name).toBe('AnimatedInterpolation');
    });

    it.each([
      ['starts below 0', -Math.PI / 4, -Math.PI / 8],
      ['sweeps past 2π', 2 * Math.PI, 2 * Math.PI + Math.PI / 3],
    ])(
      'follows the arc when the sector %s',
      async (_label, sectorStart, current) => {
        const endAngle = new Animated.Value(current);
        const { result } = await renderHook(() =>
          useAnimatedSectorPath({
            driver: rnAnimatedDriver,
            radius: 40,
            startAngle: sectorStart,
            endAngle,
            center,
          })
        );

        const actual = (
          result.current as unknown as { __getValue: () => string }
        ).__getValue();
        const expected = getSectorPath({
          radius: 40,
          startAngle: sectorStart,
          endAngle: current,
          center,
        });
        const commands = (path: string) =>
          path.split(' ').filter((token) => Number.isNaN(Number(token)));
        const numbers = (path: string) =>
          path
            .split(' ')
            .map(Number)
            .filter((n) => !Number.isNaN(n));

        expect(commands(actual)).toEqual(commands(expected));
        expect(numbers(actual)).toHaveLength(numbers(expected).length);
        numbers(expected).forEach((n, i) => {
          expect(numbers(actual)[i]).toBeCloseTo(n, 0);
        });
      }
    );
  });

  describe('both radius and endAngle animated', () => {
    it('starts as an empty string before any listener fires', async () => {
      const radius = new Animated.Value(40);
      const endAngle = new Animated.Value(0);
      const { result } = await renderHook(() =>
        useAnimatedSectorPath({
          driver: rnAnimatedDriver,
          radius,
          startAngle,
          endAngle,
          center,
        })
      );

      expect(result.current).toBe('');
    });

    it('recomputes the path from the latest radius and endAngle values', async () => {
      const radius = new Animated.Value(40);
      const endAngle = new Animated.Value(0);
      const { result } = await renderHook(() =>
        useAnimatedSectorPath({
          driver: rnAnimatedDriver,
          radius,
          startAngle,
          endAngle,
          center,
        })
      );

      await act(() => {
        radius.setValue(60);
        endAngle.setValue(Math.PI / 2);
      });

      expect(result.current).toBe(
        getSectorPath({
          radius: 60,
          startAngle,
          endAngle: Math.PI / 2,
          center,
        })
      );
    });

    it('starts from the given initial radius and end angle', async () => {
      const radius = new Animated.Value(60);
      const endAngle = new Animated.Value(Math.PI / 2);
      const { result } = await renderHook(() =>
        useAnimatedSectorPath({
          driver: rnAnimatedDriver,
          radius,
          startAngle,
          endAngle,
          center,
          initialRadius: 60,
          initialEndAngle: Math.PI / 2,
        })
      );

      expect(result.current).toBe(
        getSectorPath({ radius: 60, startAngle, endAngle: Math.PI / 2, center })
      );
    });

    it('keeps the initial radius when only the end angle moves', async () => {
      const radius = new Animated.Value(60);
      const endAngle = new Animated.Value(0);
      const { result } = await renderHook(() =>
        useAnimatedSectorPath({
          driver: rnAnimatedDriver,
          radius,
          startAngle,
          endAngle,
          center,
          initialRadius: 60,
          initialEndAngle: 0,
        })
      );

      await act(() => {
        endAngle.setValue(Math.PI);
      });

      expect(result.current).toBe(
        getSectorPath({ radius: 60, startAngle, endAngle: Math.PI, center })
      );
    });

    it('stays empty when both values are derived nodes it cannot follow', async () => {
      const radius = Animated.multiply(new Animated.Value(40), 1);
      const endAngle = Animated.multiply(new Animated.Value(0), 1);
      const { result } = await renderHook(() =>
        useAnimatedSectorPath({
          driver: rnAnimatedDriver,
          radius,
          startAngle,
          endAngle,
          center,
          maxRadius: 40,
        })
      );

      expect(result.current).toBe('');
    });

    it('removes listeners on unmount', async () => {
      const radius = new Animated.Value(40);
      const endAngle = new Animated.Value(0);
      const removeRadiusListener = jest.spyOn(radius, 'removeListener');
      const removeEndAngleListener = jest.spyOn(endAngle, 'removeListener');

      const { unmount } = await renderHook(() =>
        useAnimatedSectorPath({
          driver: rnAnimatedDriver,
          radius,
          startAngle,
          endAngle,
          center,
        })
      );
      await unmount();

      expect(removeRadiusListener).toHaveBeenCalledTimes(1);
      expect(removeEndAngleListener).toHaveBeenCalledTimes(1);
    });
  });

  describe('sectors larger than half a circle', () => {
    // SVG arc flags must be exactly 0 or 1. Sampling the path and blending
    // two samples whose large-arc flag differs gives a value in between,
    // which renderers reject or draw as the wrong arc.
    const largeArcFlags = (path: string) => {
      const tokens = path.split(' ');
      return tokens
        .map((token, i) => (token === 'A' ? Number(tokens[i + 4]) : NaN))
        .filter((n) => !Number.isNaN(n));
    };

    it.each([
      ['just under half a turn', Math.PI - 0.05, 0],
      ['just over half a turn', Math.PI + 0.05, 1],
    ])(
      'keeps the large-arc flag whole %s',
      async (_label, current, expectedFlag) => {
        const endAngle = new Animated.Value(current);
        const { result } = await renderHook(() =>
          useAnimatedSectorPath({
            driver: rnAnimatedDriver,
            radius: 40,
            startAngle,
            endAngle,
            center,
            innerRadius: 10,
          })
        );

        const path = (
          result.current as unknown as { __getValue: () => string }
        ).__getValue();

        expect(largeArcFlags(path)).toEqual([expectedFlag, expectedFlag]);
      }
    );
  });
});
