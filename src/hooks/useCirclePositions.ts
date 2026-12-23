import { useMemo } from 'react';
import { pointOnCircle } from '../utils';
import { computeComponentAngles, evenAngle } from '../utils/circle';
import {
  normalizeAngles,
  throwIfErrors,
  validateWeights,
} from '../utils/validation';

/**
 * A point on the circle. `x` and `y` are offsets from the center in screen
 * co-ordinates, and `angle` is in radians, measured as `CircleLayout` does:
 * 0 is the leftmost point and angles increase clockwise.
 */
export type CirclePosition = {
  x: number;
  y: number;
  angle: number;
};

export type CirclePositionsConfig = {
  count: number;
  radius: number;
  startAngle?: number;
  sweepAngle?: number;
  /**
   * One positive number per point, to space the points in proportion, as the
   * `weights` prop of `CircleLayout` does. The hooks throw when the length
   * differs from `count` or a weight is not a finite number greater than 0.
   * Compared by value, so a new array on every render is fine.
   * @default undefined
   */
  weights?: number[];
};

/**
 * Computes the position of a point on a circle.
 * @param radians - The angle of the point, in radians.
 * @param radius - The radius of the circle.
 * @returns The position of the point, with its angle wrapped to one turn.
 */
function toPosition(radians: number, radius: number): CirclePosition {
  const angle = radians % (2 * Math.PI);
  const { x, y } = pointOnCircle({ radius, radians: angle });
  return { x, y, angle };
}

/**
 * The angles `CircleLayout` gives `count` components.
 * @param config - The count, angles and weights passed to the hook.
 * @param config.count - The number of points.
 * @param config.weights - Optional weights, one per point.
 * @returns The angle of each point, the even step between them and the
 * normalized start angle.
 * @throws {Error} If `weights` is not one positive finite number per point.
 */
function pointAngles({
  count,
  weights,
  ...angles
}: Omit<CirclePositionsConfig, 'radius'>) {
  throwIfErrors(weights ? validateWeights(weights, count) : []);

  const { startAngle, sweepAngle } = normalizeAngles(angles);
  return {
    startAngle,
    ...computeComponentAngles({ count, startAngle, sweepAngle, weights }),
  };
}

/**
 * Keeps the same array while its values stay the same, so that callers who
 * build `weights` during render don't get new positions every time.
 * @param weights - The weights passed to the hook.
 * @returns A copy that only changes when a value changes.
 */
function useStableWeights(weights: number[] | undefined): number[] | undefined {
  const key = weights?.join();
  // eslint-disable-next-line react-hooks/exhaustive-deps, @eslint-react/exhaustive-deps -- `key` stands for the values of `weights`
  return useMemo(() => weights && [...weights], [key]);
}

/**
 * Computes the positions of points on a circle, placed as `CircleLayout`
 * places its components.
 * @param param - The configuration object.
 * @param param.count - The number of points.
 * @param param.radius - The radius of the circle.
 * @param param.startAngle - The starting angle.
 * @param param.sweepAngle - The sweep angle.
 * @param param.weights - Optional weights for data-proportional placement.
 * @returns An array of positions of the points on the circle.
 * @throws {Error} If `weights` is not one positive finite number per point.
 */
export function useCirclePositions({
  count,
  radius,
  startAngle,
  sweepAngle,
  weights,
}: CirclePositionsConfig): CirclePosition[] {
  const stableWeights = useStableWeights(weights);

  return useMemo(() => {
    if (count <= 0 && !stableWeights?.length) return [];

    return pointAngles({
      count,
      startAngle,
      sweepAngle,
      weights: stableWeights,
    }).componentAngles.map((radians) => toPosition(radians, radius));
  }, [count, radius, startAngle, sweepAngle, stableWeights]);
}

/**
 * Computes the position of a single point on a circle.
 * @param param - The configuration object.
 * @param param.index - The index of the point. With `weights` it must be a
 * whole number from 0 to `count - 1`.
 * @param param.count - The number of points.
 * @param param.radius - The radius of the circle.
 * @param param.startAngle - The starting angle.
 * @param param.sweepAngle - The sweep angle.
 * @param param.weights - Optional weights for data-proportional placement.
 * @returns The position of the point on the circle.
 * @throws {Error} If `weights` is not one positive finite number per point, or
 * if `index` has no weight.
 */
export function useCirclePosition({
  index,
  count,
  radius,
  startAngle,
  sweepAngle,
  weights,
}: CirclePositionsConfig & { index: number }): CirclePosition {
  const stableWeights = useStableWeights(weights);

  return useMemo(() => {
    const points = pointAngles({
      count,
      startAngle,
      sweepAngle,
      weights: stableWeights,
    });
    // Evenly spaced points carry on past either end, but a weighted layout
    // has no spacing to carry on with.
    const radians = stableWeights
      ? points.componentAngles[index]
      : evenAngle(points.startAngle, points.sectorAngle, index);
    if (radians === undefined) {
      throw new Error(`Index (${index}) has no weight`);
    }

    return toPosition(radians, radius);
  }, [index, count, radius, startAngle, sweepAngle, stableWeights]);
}
