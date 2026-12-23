import { Text } from 'react-native';
import { render, renderHook } from '@testing-library/react-native';

import { pointAt, readPlacement } from '../../__fixtures__/placement';
import { CircleLayout, useCirclePosition, useCirclePositions } from '../..';

const RADIUS = 100;
const WEIGHTS = [1, 2, 3, 4];

const CASES = [
  { name: 'a full circle', startAngle: 0, sweepAngle: undefined },
  { name: 'a rotated full circle', startAngle: -1, sweepAngle: 2 * Math.PI },
  { name: 'a partial sweep', startAngle: 0.5, sweepAngle: Math.PI },
  { name: 'a negative sweep', startAngle: 0, sweepAngle: -Math.PI / 2 },
];

describe.each(CASES)(
  'weighted position hooks match CircleLayout on $name',
  ({ startAngle, sweepAngle }) => {
    const config = {
      radius: RADIUS,
      startAngle,
      sweepAngle,
      weights: WEIGHTS,
    };

    const placedPoints = async () => {
      const screen = await render(
        <CircleLayout
          visible
          {...config}
          components={WEIGHTS.map((weight) => (
            <Text key={weight}>{weight}</Text>
          ))}
        />
      );
      return WEIGHTS.map((weight) =>
        readPlacement(
          screen.getByText(String(weight), { includeHiddenElements: true })
        )
      );
    };

    it('useCirclePositions', async () => {
      const placed = await placedPoints();
      const { result } = await renderHook(() =>
        useCirclePositions({ count: WEIGHTS.length, ...config })
      );

      expect(result.current).toHaveLength(WEIGHTS.length);
      result.current.forEach((position, i) => {
        expect(position.x).toBeCloseTo(placed[i]!.x, 5);
        expect(position.y).toBeCloseTo(placed[i]!.y, 5);
        // The reported angle describes the same point.
        const point = pointAt(RADIUS, position.angle);
        expect(point.x).toBeCloseTo(placed[i]!.x, 5);
        expect(point.y).toBeCloseTo(placed[i]!.y, 5);
      });
    });

    it('useCirclePosition', async () => {
      const placed = await placedPoints();

      for (const [index, expected] of placed.entries()) {
        const { result } = await renderHook(() =>
          useCirclePosition({ index, count: WEIGHTS.length, ...config })
        );
        expect(result.current.x).toBeCloseTo(expected.x, 5);
        expect(result.current.y).toBeCloseTo(expected.y, 5);
      }
    });
  }
);

describe('weighted position hooks', () => {
  it('returns the start of each weighted share', async () => {
    const { result } = await renderHook(() =>
      useCirclePositions({ count: 3, radius: RADIUS, weights: [1, 2, 1] })
    );

    expect(result.current.map((p) => p.angle)).toEqual([
      0,
      Math.PI / 2,
      (3 * Math.PI) / 2,
    ]);
  });

  it.each([
    ['too few weights', [1, 2], 'Weights length (2) must match'],
    ['too many weights', [1, 2, 3, 4], 'Weights length (4) must match'],
    ['a zero weight', [1, 0, 1], 'All weights must be finite'],
    ['a negative weight', [1, -1, 1], 'All weights must be finite'],
    ['a non-finite weight', [1, NaN, 1], 'All weights must be finite'],
  ])('throws like CircleLayout for %s', async (_, weights, message) => {
    const config = { count: 3, radius: RADIUS, weights };

    await expect(renderHook(() => useCirclePositions(config))).rejects.toThrow(
      message
    );
    await expect(
      renderHook(() => useCirclePosition({ index: 0, ...config }))
    ).rejects.toThrow(message);
  });

  it('accepts no points and no weights', async () => {
    const { result } = await renderHook(() =>
      useCirclePositions({ count: 0, radius: RADIUS, weights: [] })
    );

    expect(result.current).toEqual([]);
  });

  it.each([-1, 3, 0.5])(
    'useCirclePosition throws for index %s, which has no weight',
    async (index) => {
      await expect(
        renderHook(() =>
          useCirclePosition({
            index,
            count: 3,
            radius: RADIUS,
            weights: [1, 2, 3],
          })
        )
      ).rejects.toThrow(`Index (${index})`);
    }
  );

  it('keeps the same result for a new array with equal weights', async () => {
    const { result, rerender } = await renderHook(() => ({
      all: useCirclePositions({ count: 3, radius: RADIUS, weights: [1, 2, 3] }),
      one: useCirclePosition({
        index: 1,
        count: 3,
        radius: RADIUS,
        weights: [1, 2, 3],
      }),
    }));
    const first = result.current;

    await rerender({});

    expect(result.current.all).toBe(first.all);
    expect(result.current.one).toBe(first.one);
  });

  it('recomputes when the weights change, even in the same array', async () => {
    const weights = [1, 1];
    const { result, rerender } = await renderHook(() =>
      useCirclePositions({ count: 2, radius: RADIUS, weights })
    );
    expect(result.current[1]!.angle).toBeCloseTo(Math.PI);

    weights[1] = 3;
    weights[0] = 1;
    await rerender({});

    expect(result.current[1]!.angle).toBeCloseTo(Math.PI / 2);
  });
});

describe('position hook angles', () => {
  it('wraps a negative startAngle as CircleLayout does', async () => {
    const config = { count: 4, radius: RADIUS, startAngle: -Math.PI / 2 };
    const { result } = await renderHook(() => ({
      all: useCirclePositions(config),
      one: useCirclePosition({ index: 0, ...config }),
    }));

    expect(result.current.all[0]!.angle).toBeCloseTo((3 * Math.PI) / 2);
    expect(result.current.one.angle).toBeCloseTo((3 * Math.PI) / 2);
  });
});
