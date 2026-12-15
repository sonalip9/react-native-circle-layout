import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { AnimatedNode, AnimationDriver } from '../animation/types';
import { getDonutSectorPath, getSectorPath } from '../utils';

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
   * The angle at which the sector starts, in radians.
   */
  startAngle: number;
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

type PathBuilder = (radius: number, endAngle: number) => string;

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
 * @returns The path, or undefined when both values are animated.
 */
function deriveSectorPath<D extends AnimationDriver>({
  driver,
  buildPath,
  radius,
  endAngle,
  startAngle,
  maxRadius,
}: {
  driver: D;
  buildPath: PathBuilder;
  radius: AnimatedNode<D> | number;
  endAngle: AnimatedNode<D> | number;
  startAngle: number;
  maxRadius: number | undefined;
}): AnimatedNode<D> | string | undefined {
  if (typeof radius === 'number' && typeof endAngle === 'number') {
    return buildPath(radius, endAngle);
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
    return driver.interpolate(radius, (s) => buildPath(s, endAngle), {
      endValue: maxRadius,
    }) as AnimatedNode<D>;
  }

  if (typeof radius === 'number') {
    // The end angle sweeps out from this sector's own start angle, which
    // can be below 0 or above 2π, so sample that full turn rather than
    // [0, 2π]: outside its input range the interpolation extrapolates
    // linearly and distorts the arc. The large-arc flag flips at half a
    // turn, so that point is a breakpoint: blending across it would give
    // a fractional flag, which is not a valid arc.
    return driver.interpolate(endAngle, (a) => buildPath(radius, a), {
      startValue: startAngle,
      endValue: startAngle + Math.PI * 2,
      breakpoints: [startAngle + Math.PI],
    }) as AnimatedNode<D>;
  }

  // Both are animated. Listeners can only follow plain animated values, so
  // the caller handles that case; derived nodes can't drive a path at all.
  return undefined;
}

/**
 * Follows two animated values with listeners and rebuilds the path whenever
 * either one moves.
 * @param input The driver, the values to follow and where they start.
 * @param input.driver The driver whose listeners are used.
 * @param input.buildPath Builds the path for a radius and an end angle.
 * @param input.radius The animated radius, or undefined to follow nothing.
 * @param input.endAngle The animated end angle, or undefined to follow nothing.
 * @param input.initialRadius The radius to start from.
 * @param input.initialEndAngle The end angle to start from.
 * @returns The latest path.
 */
function useListenedSectorPath<D extends AnimationDriver>({
  driver,
  buildPath,
  radius,
  endAngle,
  initialRadius,
  initialEndAngle,
}: {
  driver: D;
  buildPath: PathBuilder;
  radius: AnimatedNode<D> | undefined;
  endAngle: AnimatedNode<D> | undefined;
  initialRadius: number | undefined;
  initialEndAngle: number | undefined;
}): string {
  const isSeeded = initialRadius !== undefined || initialEndAngle !== undefined;
  const [path, setPath] = useState(() =>
    isSeeded ? buildPath(initialRadius ?? 0, initialEndAngle ?? 0) : ''
  );
  const currentRadiusRef = useRef(initialRadius ?? 0);
  const currentEndAngleRef = useRef(initialEndAngle ?? 0);

  useEffect(() => {
    if (radius === undefined || endAngle === undefined) return;

    const recalculatePath = () => {
      setPath(buildPath(currentRadiusRef.current, currentEndAngleRef.current));
    };

    const removeRadiusListener = driver.addValueListener(radius, (value) => {
      currentRadiusRef.current = value;
      recalculatePath();
    });
    const removeEndAngleListener = driver.addValueListener(
      endAngle,
      (value) => {
        currentEndAngleRef.current = value;
        recalculatePath();
      }
    );

    return () => {
      removeRadiusListener();
      removeEndAngleListener();
    };
  }, [driver, radius, endAngle, buildPath]);

  return path;
}

/**
 * Derives the SVG path for an animated sector from a (possibly animated)
 * radius and end angle.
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
 * @param props.startAngle The angle at which the sector starts, in radians.
 * @param props.endAngle The angle at which the sector ends. Can be a static number or an animated node.
 * @param props.center The center point of the circle on which the sector is drawn.
 * @param props.innerRadius When provided and > 0, the path describes an annular sector (donut slice) instead of a full sector pie slice.
 * @param props.maxRadius The maximum value `radius` will animate through. Required for a correct path whenever `radius` is an animated node.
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
  maxRadius,
  initialRadius,
  initialEndAngle,
}: UseAnimatedSectorPath<D>): AnimatedNode<D> | string => {
  const buildPath = useCallback(
    (r: number, a: number) =>
      innerRadius && innerRadius > 0
        ? getDonutSectorPath({
            radius: r,
            innerRadius,
            startAngle,
            endAngle: a,
            center,
          })
        : getSectorPath({ radius: r, startAngle, endAngle: a, center }),
    [innerRadius, startAngle, center]
  );
  const bothListenable =
    driver.isAnimatedValue(radius) && driver.isAnimatedValue(endAngle);

  const derivedPath = useMemo(
    () =>
      bothListenable
        ? undefined
        : deriveSectorPath({
            driver,
            buildPath,
            radius,
            endAngle,
            startAngle,
            maxRadius,
          }),
    [bothListenable, driver, buildPath, radius, endAngle, startAngle, maxRadius]
  );

  const listenerPath = useListenedSectorPath({
    driver,
    buildPath,
    radius: bothListenable ? (radius as AnimatedNode<D>) : undefined,
    endAngle: bothListenable ? (endAngle as AnimatedNode<D>) : undefined,
    initialRadius,
    initialEndAngle,
  });

  return bothListenable ? listenerPath : (derivedPath ?? '');
};
