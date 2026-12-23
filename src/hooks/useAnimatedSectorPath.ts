import { useCallback, useLayoutEffect, useMemo, useState } from 'react';

import type { AnimatedNode, AnimationDriver } from '../animation/types';
import { getDonutSectorPath, getSectorPath } from '../utils';
import {
  getRoundedSectorPath,
  type SectorTrim,
  trimSector,
} from '../utils/sectorShape';

type UseAnimatedSectorPath<D extends AnimationDriver> = {
  /**
   * The driver used to power the animated interpolations.
   */
  driver: D;
  /**
   * The radius of the sector. Can be a static number or an animated node.
   */
  radius: AnimatedNode<D> | number;
  /**
   * The angle at which the sector starts, in radians. When this is an animated
   * node, the path follows it, the radius and the end angle with listeners.
   */
  startAngle: AnimatedNode<D> | number;
  /**
   * The angle at which the sector ends. Can be a static number or an animated node.
   */
  endAngle: AnimatedNode<D> | number;
  /**
   * The center point of the circle on which the sector is drawn.
   */
  center: { x: number; y: number };
  /**
   * When provided and > 0, the path describes an annular sector (donut slice)
   * instead of a full sector pie slice.
   */
  innerRadius?: number;
  /**
   * The angle left out at each edge, for a gap between sectors.
   * @default { start: 0, end: 0 }
   */
  trim?: SectorTrim;
  /**
   * The radius of the sector's corners.
   * @default 0
   */
  cornerRadius?: number;
  /**
   * The maximum value `radius` will animate through. Required for a correct
   * path whenever `radius` is an animated node: the interpolation samples
   * `radius` across `[0, maxRadius]`, so an omitted or too-small value makes
   * every sample land near the bottom of that range and the path gets
   * linearly extrapolated far outside it once the real (pixel-scale) radius
   * ticks in — producing a distorted, glitchy shape instead of a smooth
   * sweep. Ignored when `radius` is a plain number.
   */
  maxRadius?: number;
  /**
   * The start angle the path starts from when `startAngle` is animated.
   * @default 0
   */
  initialStartAngle?: number;
  /**
   * The radius the path starts from when both `radius` and `endAngle` are
   * animated. A listener only learns a value when the value changes, so
   * without this the path starts from 0 until the radius first moves.
   * @default 0
   */
  initialRadius?: number;
  /**
   * The end angle the path starts from when both `radius` and `endAngle`
   * are animated. See `initialRadius`.
   * @default 0
   */
  initialEndAngle?: number;
};

// Keeps a donut a donut when its radius reaches 0: an inner radius of 0 draws a
// pie slice, and a path can't be interpolated between those two shapes.
const MIN_INNER_RADIUS = 0.01;

type PathBuilder = (
  radius: number,
  startAngle: number,
  endAngle: number
) => string;

/**
 * Derives the sector path when at most one of `radius` and `endAngle` is
 * animated: a plain string when neither is, or one interpolated node driven
 * by whichever is.
 * @param input The driver, the path builder and the sector's values.
 * @param input.driver The driver used to build the interpolation.
 * @param input.buildPath Builds the path for a radius and an end angle.
 * @param input.radius The radius, a number or an animated node.
 * @param input.endAngle The end angle, a number or an animated node.
 * @param input.startAngle The angle at which the sector starts.
 * @param input.maxRadius The largest value an animated radius reaches.
 * @param input.trimmedAngle The angle the path leaves out of the sweep.
 * @returns The path, or undefined when both values are animated.
 */
function deriveSectorPath<D extends AnimationDriver>({
  driver,
  buildPath,
  radius,
  endAngle,
  startAngle,
  maxRadius,
  trimmedAngle,
}: {
  driver: D;
  buildPath: PathBuilder;
  radius: AnimatedNode<D> | number;
  endAngle: AnimatedNode<D> | number;
  startAngle: number;
  maxRadius: number | undefined;
  trimmedAngle: number;
}): AnimatedNode<D> | string | undefined {
  if (typeof radius === 'number' && typeof endAngle === 'number') {
    return buildPath(radius, startAngle, endAngle);
  }

  if (typeof endAngle === 'number') {
    if (maxRadius === undefined) {
      console.warn(
        '[useAnimatedSectorPath] `radius` is an animated node but `maxRadius` was not provided. ' +
          'The interpolation domain defaults to [0, 1], which will produce a distorted path once ' +
          "the animated radius moves outside that range. Pass `maxRadius` (the sector's peak " +
          'resting radius) to fix this.'
      );
    }
    return driver.interpolate(
      radius,
      (s) => buildPath(s, startAngle, endAngle),
      {
        endValue: maxRadius,
      }
    ) as AnimatedNode<D>;
  }

  if (typeof radius === 'number') {
    // The end angle sweeps out from this sector's own start angle, which
    // can be below 0 or above 2π, so sample that full turn rather than
    // [0, 2π]: outside its input range the interpolation extrapolates
    // linearly and distorts the arc. The large-arc flag flips at half a
    // turn of what is drawn, so that point is a breakpoint: blending across
    // it would give a fractional flag, which is not a valid arc.
    return driver.interpolate(
      endAngle,
      (a) => buildPath(radius, startAngle, a),
      {
        startValue: startAngle,
        endValue: startAngle + Math.PI * 2,
        // With a trim, step just past the flip: rounding in the trimmed
        // angles could otherwise leave both samples on the same side.
        breakpoints: trimmedAngle
          ? [
              startAngle + trimmedAngle,
              startAngle + Math.PI + trimmedAngle + 1e-9,
            ]
          : [startAngle + Math.PI],
      }
    ) as AnimatedNode<D>;
  }

  // Both are animated. Listeners can only follow plain animated values, so
  // the caller handles that case; derived nodes can't drive a path at all.
  return undefined;
}

/** The numbers a sector path is built from. */
type SectorNumbers = { radius: number; startAngle: number; endAngle: number };

const SECTOR_KEYS = ['radius', 'startAngle', 'endAngle'] as const;

/**
 * Follows a sector's animated values with listeners and rebuilds the path
 * whenever one moves.
 * @param input The driver, the values to follow and where they start.
 * @param input.driver The driver whose listeners are used.
 * @param input.buildPath Builds the path for a sector's numbers.
 * @param input.values The sector's numbers and animated nodes, or undefined
 * to follow nothing. A plain number is used as it is.
 * @param input.initial The numbers each node starts from.
 * @returns The latest path, or an empty one until something is known.
 */
function useListenedSectorPath<D extends AnimationDriver>({
  driver,
  buildPath,
  values,
  initial,
}: {
  driver: D;
  buildPath: PathBuilder;
  values: Record<keyof SectorNumbers, AnimatedNode<D> | number> | undefined;
  initial: Partial<SectorNumbers>;
}): string {
  const [heard, setHeard] = useState<Partial<SectorNumbers>>({});
  const radius = values?.radius;
  const startAngle = values?.startAngle;
  const endAngle = values?.endAngle;

  // A layout effect, so that it listens before anything sets these values
  // from an effect.
  useLayoutEffect(() => {
    const nodes = { radius, startAngle, endAngle };
    const removers = SECTOR_KEYS.flatMap((key) => {
      const node = nodes[key];
      if (node === undefined || typeof node === 'number') return [];
      return driver.addValueListener(node, (value) => {
        setHeard((previous) => ({ ...previous, [key]: value }));
      });
    });

    return () => {
      removers.forEach((remove) => remove());
      // Whatever follows next starts from `initial`, not from old numbers.
      if (removers.length > 0) setHeard({});
    };
  }, [driver, radius, startAngle, endAngle]);

  if (values === undefined) return '';
  const isSeeded = SECTOR_KEYS.some((key) => initial[key] !== undefined);
  if (!isSeeded && Object.keys(heard).length === 0) return '';

  const read = (key: keyof SectorNumbers) => {
    const value = values[key];
    return typeof value === 'number'
      ? value
      : (heard[key] ?? initial[key] ?? 0);
  };
  return buildPath(read('radius'), read('startAngle'), read('endAngle'));
}

/**
 * Derives the SVG path for an animated sector from a (possibly animated)
 * radius and end angle.
 *
 * With an animated `startAngle`, all three values are followed with
 * listeners.
 *
 * Animated numeric nodes only carry numbers, so a path string can't be
 * driven by a single animated node. When only one of `radius`/`endAngle` is
 * animated (or neither is), the path is a pure derivation of the current
 * props and is computed via `driver.interpolate`/`getSectorPath` in
 * `useMemo`, staying on the driver's native-driven interpolation path where
 * possible. When BOTH are animated, the two values tick independently, so
 * the path is recomputed from listeners that track the latest known numbers
 * in refs (avoiding stale closures) and is surfaced via React state, updated
 * only from those listener callbacks (an external system subscription),
 * never synchronously within the effect body. `initialRadius` and
 * `initialEndAngle` give the path a correct starting shape before either
 * value moves.
 * @param props The properties for deriving the animated sector path.
 * @param props.driver The driver used to power the animated interpolations.
 * @param props.radius The radius of the sector. Can be a static number or an animated node.
 * @param props.startAngle The angle at which the sector starts, in radians. Can be a static number or an animated node.
 * @param props.endAngle The angle at which the sector ends. Can be a static number or an animated node.
 * @param props.center The center point of the circle on which the sector is drawn.
 * @param props.innerRadius When provided and > 0, the path describes an annular sector (donut slice) instead of a full sector pie slice.
 * @param props.trim The angle left out at each edge.
 * @param props.cornerRadius The radius of the sector's corners.
 * @param props.maxRadius The maximum value `radius` will animate through. Required for a correct path whenever `radius` is an animated node.
 * @param props.initialStartAngle The start angle the path starts from when it is animated.
 * @param props.initialRadius The radius the path starts from when both values are animated.
 * @param props.initialEndAngle The end angle the path starts from when both values are animated.
 * @returns The animated (or static) SVG path for the sector.
 */
export const useAnimatedSectorPath = <D extends AnimationDriver>({
  driver,
  radius,
  startAngle,
  endAngle,
  center,
  innerRadius,
  trim,
  cornerRadius = 0,
  maxRadius,
  initialRadius,
  initialStartAngle,
  initialEndAngle,
}: UseAnimatedSectorPath<D>): AnimatedNode<D> | string => {
  const trimStart = trim?.start ?? 0;
  const trimEnd = trim?.end ?? 0;
  const buildPath = useCallback(
    (r: number, from: number, to: number) => {
      const angles = trimSector(from, to, { start: trimStart, end: trimEnd });
      // A shrinking sector can pass through its new inner radius.
      const inner =
        innerRadius && innerRadius > 0
          ? Math.max(Math.min(innerRadius, r), MIN_INNER_RADIUS)
          : 0;
      const sector = { radius: r, ...angles, center };
      if (cornerRadius > 0) {
        return getRoundedSectorPath({
          ...sector,
          innerRadius: inner,
          cornerRadius,
        });
      }
      return inner > 0
        ? getDonutSectorPath({ ...sector, innerRadius: inner })
        : getSectorPath(sector);
    },
    [innerRadius, center, trimStart, trimEnd, cornerRadius]
  );
  const followsStart = driver.isAnimatedValue(startAngle);
  const isListened =
    followsStart ||
    (driver.isAnimatedValue(radius) && driver.isAnimatedValue(endAngle));

  const derivedPath = useMemo(
    () =>
      isListened
        ? undefined
        : deriveSectorPath({
            driver,
            buildPath,
            radius,
            endAngle,
            startAngle: startAngle as number,
            maxRadius,
            trimmedAngle: trimStart + trimEnd,
          }),
    [
      isListened,
      driver,
      buildPath,
      radius,
      endAngle,
      startAngle,
      maxRadius,
      trimStart,
      trimEnd,
    ]
  );

  const listenedPath = useListenedSectorPath({
    driver,
    buildPath,
    values: isListened
      ? {
          radius: radius as AnimatedNode<D> | number,
          startAngle: startAngle as AnimatedNode<D> | number,
          endAngle: endAngle as AnimatedNode<D> | number,
        }
      : undefined,
    initial: {
      radius: initialRadius,
      // A plain start angle is read directly.
      startAngle: followsStart ? initialStartAngle : undefined,
      endAngle: initialEndAngle,
    },
  });

  return isListened ? listenedPath : (derivedPath ?? '');
};
