import { useMemo } from 'react';
import { pointOnCircle } from '../utils';
import { computeComponentAngles, normalizeSweepAngle } from '../utils/circle';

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
 * The angles of `count` evenly spread points.
 * @param count - The number of points.
 * @param startAngle - The starting angle.
 * @param sweepAngle - The sweep angle.
 * @returns The angle of each point, in radians.
 */
function pointAngles(
  count: number,
  startAngle: number,
  sweepAngle: number
): number[] {
  return computeComponentAngles({
    count,
    startAngle,
    sweepAngle: normalizeSweepAngle(sweepAngle),
  }).componentAngles;
}

/**
 * Computes the positions of points on a circle.
 * @param param - The configuration object.
 * @param param.count - The number of points.
 * @param param.radius - The radius of the circle.
 * @param param.startAngle - The starting angle.
 * @param param.sweepAngle - The sweep angle.
 * @returns An array of positions of the points on the circle.
 */
export function useCirclePositions({
  count,
  radius,
  startAngle = 0,
  sweepAngle = 2 * Math.PI,
}: CirclePositionsConfig): CirclePosition[] {
  return useMemo(() => {
    if (count <= 0) return [];

    return pointAngles(count, startAngle, sweepAngle).map((radians) =>
      toPosition(radians, radius)
    );
  }, [count, radius, startAngle, sweepAngle]);
}

/**
 * Computes the position of a single point on a circle.
 * @param param - The configuration object.
 * @param param.index - The index of the point.
 * @param param.count - The number of points.
 * @param param.radius - The radius of the circle.
 * @param param.startAngle - The starting angle.
 * @param param.sweepAngle - The sweep angle.
 * @returns The position of the point on the circle.
 */
export function useCirclePosition({
  index,
  count,
  radius,
  startAngle = 0,
  sweepAngle = 2 * Math.PI,
}: CirclePositionsConfig & { index: number }): CirclePosition {
  return useMemo(() => {
    const { sectorAngle } = computeComponentAngles({
      count,
      startAngle,
      sweepAngle: normalizeSweepAngle(sweepAngle),
    });

    return toPosition(startAngle + sectorAngle * index, radius);
  }, [index, count, radius, startAngle, sweepAngle]);
}
