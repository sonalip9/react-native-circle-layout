import type { GradientStop, SectorGradient } from '../types';
import { pointOnCircle } from './circle';

/**
 * A gradient placed on a sector's canvas, in canvas co-ordinates.
 */
export type GradientShape = { stops: GradientStop[] } & (
  | { type: 'linear'; x1: number; y1: number; x2: number; y2: number }
  | { type: 'radial'; cx: number; cy: number; r: number }
);

/**
 * Places a gradient on the circle, so that it doesn't move as a sector sweeps
 * and sectors of one size continue each other.
 * @param gradient The gradient asked for.
 * @param circle The circle the sector is part of.
 * @param circle.center The center of the circle on the canvas.
 * @param circle.center.x Its x co-ordinate.
 * @param circle.center.y Its y co-ordinate.
 * @param circle.outerRadius The sector's resting outer radius.
 * @param circle.innerRadius The sector's inner radius.
 * @returns Where to draw it.
 */
export function getGradientShape(
  gradient: SectorGradient,
  {
    center,
    outerRadius,
    innerRadius,
  }: {
    center: { x: number; y: number };
    outerRadius: number;
    innerRadius: number;
  }
): GradientShape {
  if (gradient.type === 'radial') {
    // Offsets count from the inner edge of the ring, not from the center.
    const hole = innerRadius / outerRadius;
    return {
      type: 'radial',
      cx: center.x,
      cy: center.y,
      r: outerRadius,
      stops: gradient.stops.map((stop) => ({
        ...stop,
        offset: hole + stop.offset * (1 - hole),
      })),
    };
  }

  const { x, y } = pointOnCircle({
    radius: outerRadius,
    radians: gradient.angle ?? 0,
  });
  return {
    type: 'linear',
    x1: center.x + x,
    y1: center.y + y,
    x2: center.x - x,
    y2: center.y - y,
    stops: gradient.stops,
  };
}

/**
 * Whether two gradients draw the same, so that one written inline doesn't
 * count as a change on every render.
 * @param a One gradient.
 * @param b The other.
 * @returns Whether they are equal by value.
 */
export function isSameGradient(
  a: SectorGradient | undefined,
  b: SectorGradient | undefined
): boolean {
  if (a === undefined || b === undefined) return a === b;
  return (
    a.type === b.type &&
    (a.type !== 'linear' || a.angle === (b as typeof a).angle) &&
    a.stops.length === b.stops.length &&
    a.stops.every((stop, i) => {
      const other = b.stops[i]!;
      return (
        stop.offset === other.offset &&
        stop.color === other.color &&
        stop.opacity === other.opacity
      );
    })
  );
}

/**
 * @param value A number.
 * @returns Whether it lies between 0 and 1.
 */
const isFraction = (value: number) => value >= 0 && value <= 1;

/**
 * Checks that a gradient can be drawn.
 * @param gradient The gradient to check.
 * @returns What is wrong with it.
 */
export function validateGradient(gradient: SectorGradient): string[] {
  const { type, stops } = gradient;
  const errors: string[] = [];
  if (type !== 'linear' && type !== 'radial') {
    errors.push("type must be 'linear' or 'radial'");
  }
  if (
    gradient.type === 'linear' &&
    gradient.angle !== undefined &&
    !Number.isFinite(gradient.angle)
  ) {
    errors.push('angle must be a finite number');
  }
  if (!Array.isArray(stops) || stops.length < 2) {
    return [...errors, 'needs at least 2 stops'];
  }
  if (!stops.every(({ offset }) => isFraction(offset))) {
    errors.push('offsets must be between 0 and 1');
  }
  if (stops.some(({ offset }, i) => i > 0 && offset < stops[i - 1]!.offset)) {
    errors.push('offsets must be in ascending order');
  }
  if (!stops.every(({ color }) => typeof color === 'string' && color)) {
    errors.push('every stop needs a color');
  }
  if (!stops.every(({ opacity = 1 }) => isFraction(opacity))) {
    errors.push('opacity must be between 0 and 1');
  }
  return errors;
}
