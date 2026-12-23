import type { AnimatedNode, AnimationDriver } from '../animation/types';
import type { Layout } from '../types';

type Point = {
  x: number;
  y: number;
};

type PointAnimated<D extends AnimationDriver> = {
  x: AnimatedNode<D>;
  y: AnimatedNode<D>;
};

/**
 * The props of the polar co-ordinate of a point on the circle.
 */
export type PointOnCircle = {
  /**
   * The radius of the circle.
   */
  radius: number;
  /**
   * The angle of the point on the circle.
   */
  radians: number;
};

/**
 * Computes the x co-ordinate of a point on a circle, in screen co-ordinates.
 * Angle 0 is the leftmost point, so x = -r cos θ.
 * @param props The property of the circle
 * @param props.radius The radius of the circle.
 * @param props.radians The angle of the point on the circle.
 * @returns The x co-ordinate of the point on the circle.
 */
export function pointOnCircleX({ radius, radians }: PointOnCircle): number {
  return -radius * Math.cos(radians);
}

/**
 * Computes the y co-ordinate of a point on a circle, in screen co-ordinates
 * (y grows downwards). Angles increase clockwise from the leftmost point, so
 * y = -r sin θ and π/2 is the top.
 * @param props The property of the circle
 * @param props.radius The radius of the circle.
 * @param props.radians The angle of the point on the circle.
 * @returns The y co-ordinate of the point on the circle.
 */
export function pointOnCircleY({ radius, radians }: PointOnCircle): number {
  return -radius * Math.sin(radians);
}

/**
 * Converts the polar co-ordinates of a point on a circle to its Cartesian co-ordinate.
 * Angle 0 is the leftmost point and angles increase clockwise on screen:
 * x = -r cos θ, y = -r sin θ
 * @param props The property of the circle
 * @param props.radius The radius of the circle.
 * @param props.radians The angle of the point on the circle.
 * @returns The Cartesian co-ordinates of the point of the circle.
 */
export function pointOnCircle({ radius, radians }: PointOnCircle): Point {
  return {
    x: pointOnCircleX({ radius, radians }),
    y: pointOnCircleY({ radius, radians }),
  };
}

/**
 * The props of the polar co-ordinate of a point on the circle.
 */
export type PointOnCircleAnimated<D extends AnimationDriver> = {
  /**
   * The driver used to power the animated interpolations.
   */
  driver: D;
  /**
   * The radius of the circle.
   */
  radius: number | AnimatedNode<D>;
  /**
   * The angle of the point on the circle.
   */
  radians: number | AnimatedNode<D>;
  /**
   * The range an animated angle is sampled over.
   * @default [0, 4π]
   */
  angleRange?: ReturnType<typeof animatedAngleRange>;
};

/**
 * Converts the polar co-ordinates of a point on a circle to its Cartesian co-ordinate,
 * supporting animated nodes (produced by the given driver) for radius and/or radians.
 * x = -r cos θ, y = -r sin θ
 * @param props The property of the circle
 * @param props.driver The driver used to power the animated interpolations.
 * @param props.radius The radius of the circle. Can be a number or an animated node.
 * @param props.radians The angle of the point on the circle. Can be a number or an animated node.
 * @param props.angleRange The range an animated angle is sampled over.
 * @returns The Cartesian co-ordinates of the point of the circle, interpolated when animated.
 * @throws {Error}  If neither `radius` nor `radians` is an animated node. Use `pointOnCircle` for static values.
 */
export function pointOnCircleAnimated<D extends AnimationDriver>({
  driver,
  radians,
  radius,
  angleRange = ANIMATED_ANGLE_RANGE,
}: PointOnCircleAnimated<D>): PointAnimated<D> {
  if (typeof radians === 'number') {
    if (typeof radius === 'number') {
      throw new Error(
        'At least one of radius and radians needs to be an animated node.' +
          ' Use pointOnCircle for static values.'
      );
    } else {
      return {
        x: driver.interpolate(radius, (r) =>
          pointOnCircleX({ radius: r, radians })
        ) as AnimatedNode<D>,
        y: driver.interpolate(radius, (r) =>
          pointOnCircleY({ radius: r, radians })
        ) as AnimatedNode<D>,
      };
    }
  } else {
    return {
      x: driver.multiply(
        driver.interpolate(
          radians,
          (rad) => pointOnCircleX({ radius: 1, radians: rad }),
          angleRange
        ),
        radius
      ) as AnimatedNode<D>,
      y: driver.multiply(
        driver.interpolate(
          radians,
          (rad) => pointOnCircleY({ radius: 1, radians: rad }),
          angleRange
        ),
        radius
      ) as AnimatedNode<D>,
    };
  }
}

/**
 * Wraps any angle into `[0, 2π)`. Unlike the `%` operator, a negative angle
 * comes back positive (e.g. `-π/4` becomes `7π/4`).
 * @param radians The angle to normalize, in radians.
 * @returns The equivalent angle in `[0, 2π)`.
 */
export function normalizeAngle(radians: number): number {
  const fullTurn = 2 * Math.PI;
  return ((radians % fullTurn) + fullTurn) % fullTurn;
}

/**
 * Wraps a sweep angle into `(-2π, 2π]`, keeping its sign. Any non-zero
 * multiple of 2π becomes a full circle (`2π`) rather than `0`.
 * @param radians The sweep angle to normalize, in radians.
 * @returns The equivalent sweep angle.
 */
export function normalizeSweepAngle(radians: number): number {
  const fullTurn = 2 * Math.PI;
  const wrapped = radians % fullTurn;
  return wrapped === 0 ? fullTurn : wrapped;
}

/**
 * The angle that points the same way as `angle` and lies within half a turn
 * of `reference`, so animating from `reference` to it takes the short way.
 * @param angle The angle to move to, in radians.
 * @param reference The angle to move from, in radians.
 * @returns `angle` plus or minus whole turns.
 */
export function nearestEquivalentAngle(
  angle: number,
  reference: number
): number {
  const fullTurn = 2 * Math.PI;
  return angle + Math.round((reference - angle) / fullTurn) * fullTurn;
}

/**
 * The input range that covers an animated angle heading for `target`, for
 * angles that layout animations can carry any number of turns away. It spans
 * two whole turns on each side of the target's turn, so a value still on its
 * way from an earlier target stays inside it. It starts on a whole turn and
 * keeps the sample spacing of the default range, so both sample an angle at
 * the same points.
 * @param target The angle being animated to, in radians.
 * @returns The interpolation range.
 */
export function animatedAngleRange(target: number) {
  const fullTurn = 2 * Math.PI;
  const startValue = (Math.floor(target / fullTurn) - 2) * fullTurn;
  return {
    startValue,
    endValue: startValue + 5 * fullTurn,
    totalIterations: 250,
  };
}

/**
 * The input range used to sample an animated angle. Component angles start at
 * a normalized `startAngle` in `[0, 2π)` and run at most one full turn from
 * there (they are not wrapped back below 2π, so CIRCULAR animations always
 * move forward), so every angle lies in `[0, 4π)`.
 */
const ANIMATED_ANGLE_RANGE = {
  startValue: 0,
  endValue: 4 * Math.PI,
  totalIterations: 100,
};

/**
 * The result of dividing a circle (or arc) into equally-spaced sectors.
 */
export type SectorAngles = {
  /**
   * Whether the sweep angle is a full circle (as opposed to a partial arc).
   */
  isCompleteCircle: boolean;
  /**
   * The number of angular divisions used for spacing. `count` for full
   * circles, `count - 1` for partial arcs — see ADR-0002.
   */
  totalParts: number;
  /**
   * The angle, in radians, between two consecutive components.
   */
  sectorAngle: number;
};

/**
 * Computes the totalParts invariant (ADR-0002) and the resulting per-step
 * sector angle for `count` components evenly spaced across `sweepAngle`.
 * `sweepAngle` is expected to already be normalized (e.g. via `validateProps`
 * or a caller-side equivalent) — this function does not normalize it.
 * @param count The number of components to space around the circle.
 * @param sweepAngle The normalized sweep angle, in radians, the components span.
 * @returns The totalParts invariant and the resulting sector angle.
 */
export function computeSectorAngles(
  count: number,
  sweepAngle: number
): SectorAngles {
  const isCompleteCircle = Math.abs(sweepAngle - 2 * Math.PI) < 0.001;
  const totalParts = isCompleteCircle ? count : count - 1;
  const sectorAngle = totalParts > 0 ? sweepAngle / totalParts : 0;
  return { isCompleteCircle, totalParts, sectorAngle };
}

/**
 * The angle of the point `index` even steps after the start angle.
 * @param startAngle The angle of the first point, in radians.
 * @param sectorAngle The angle between two consecutive points, in radians.
 * @param index How many steps from the first point.
 * @returns The angle, in radians, not wrapped to one turn.
 */
export function evenAngle(
  startAngle: number,
  sectorAngle: number,
  index: number
): number {
  return startAngle + sectorAngle * index;
}

/**
 * The input for {@link computeComponentAngles}.
 */
export type ComponentAnglesInput = {
  /** The number of components on the circle. */
  count: number;
  /** The distance in radians covered from the start angle. */
  sweepAngle: number;
  /** The angle of the first component, in radians. */
  startAngle: number;
  /**
   * Optional weights for data-proportional sectors. Ignored unless there is
   * one weight per component.
   */
  weights?: number[];
};

/**
 * The angles at which each component sits and the sector each one owns.
 */
export type ComponentAngles = SectorAngles & {
  /** The angular size of each component's sector, in radians. */
  sectorAngles: number[];
  /**
   * The angle of each component, in radians. Not wrapped to one turn, so an
   * animation from the start angle always moves forward.
   */
  componentAngles: number[];
};

/**
 * Works out where each component sits on the circle and how large a sector
 * each one owns, evenly or in proportion to `weights`. On a partial sweep the
 * first and last components sit on the two ends of the sweep.
 * @param input The component count, sweep, start angle and optional weights.
 * @param input.count The number of components on the circle.
 * @param input.sweepAngle The distance in radians covered from the start angle.
 * @param input.startAngle The angle of the first component, in radians.
 * @param input.weights Optional weights for data-proportional sectors.
 * @returns The sector size of each component and the angle of each component.
 */
export function computeComponentAngles({
  count,
  sweepAngle,
  startAngle,
  weights,
}: ComponentAnglesInput): ComponentAngles {
  const sectorInfo = computeSectorAngles(count, sweepAngle);
  const { isCompleteCircle, sectorAngle } = sectorInfo;

  if (weights && weights.length === count && count > 0) {
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    const effectiveSweep = isCompleteCircle
      ? sweepAngle
      : (sweepAngle * totalWeight) / (totalWeight - weights[count - 1]!);
    const sectorAngles = weights.map((w) => (w / totalWeight) * effectiveSweep);
    let cumulative = startAngle;
    const componentAngles = sectorAngles.map((sector) => {
      const angle = cumulative;
      cumulative += sector;
      return angle;
    });
    return { ...sectorInfo, sectorAngles, componentAngles };
  }

  return {
    ...sectorInfo,
    sectorAngles: Array<number>(count).fill(sectorAngle),
    componentAngles: Array.from({ length: count }, (_, i) =>
      evenAngle(startAngle, sectorAngle, i)
    ),
  };
}

/**
 * The inputs needed to resolve one background sector's angular span and its
 * containing SVG canvas size/center, for a component placed at `index` in a
 * circle layout.
 */
export type BgGeometryInput = {
  /**
   * The index of the component this sector's background belongs to.
   */
  index: number;
  /**
   * The absolute angle (in radians) at which each component is placed.
   * @see CircleLayoutContextType.componentAngles
   */
  componentAngles: number[];
  /**
   * The angular span (in radians) from each component's placement angle to
   * the next.
   * @see CircleLayoutContextType.sectorAngles
   */
  sectorAngles: number[];
  /**
   * The totalParts invariant (ADR-0002): equal to `sectorAngles.length` for a
   * complete circle, one less for a partial arc.
   * @default sectorAngles.length (i.e. a complete circle)
   * @see CircleLayoutContextType.totalParts
   */
  totalParts?: number;
  /**
   * The radius of the circle on which the components are placed.
   */
  radius: number;
  /**
   * The outer radius of the background sector, if overridden.
   * @default radius
   */
  outerRadius?: number;
  /**
   * The largest layout of any component in the circle, used to ensure the
   * background's SVG canvas is large enough to not clip the components.
   */
  largestComponentLayout: Layout;
  /**
   * The layout of the center component, subtracted from the canvas size
   * since the center component overlaps the middle of the background.
   */
  centerComponentLayout: Layout;
  /**
   * The width of the sector's outline. Half of it is drawn outside the
   * outer radius, so the canvas grows by this much to keep it visible.
   * @default 0
   */
  strokeWidth?: number;
};

/**
 * A background sector's resolved angular span and its containing SVG
 * canvas geometry.
 */
export type BgGeometry = {
  /**
   * The angle at which this sector starts, in radians.
   */
  startAngleInRadians: number;
  /**
   * The angle at which this sector ends, in radians.
   */
  endAngleInRadians: number;
  /**
   * The width/height of the (square) SVG canvas the sector is drawn on.
   */
  size: number;
  /**
   * The center point of the SVG canvas, in canvas-local coordinates.
   */
  center: Point;
};

/**
 * Resolves the angular span of one component's background sector, and the
 * size/center of the SVG canvas it needs to be drawn on without clipping
 * the components. Pulled out of `Bg` so this geometry can be tested
 * directly, without standing up a full `CircleLayoutContext` provider.
 *
 * The wedge is centered on its own marker (`componentAngles[index]`): its
 * boundary with each neighbor sits at the angular midpoint between the two
 * markers, so wedges stay gapless/overlap-free even when neighboring
 * sectors have different weights (including the wrap from the last index
 * back to index 0), and reduce to exact centering when neighboring sectors
 * are equal size.
 *
 * The first/last markers of a partial arc (sweepAngle < 2π) have no real
 * neighbor on their outer side — wrapping around would borrow the opposite
 * sector's width and either extend past the sweep or leave its true edge
 * uncovered, so those boundaries fall back to the un-centered marker angle
 * instead.
 * @param props The inputs needed to resolve the sector's geometry.
 * @param props.index The index of the component this sector's background belongs to.
 * @param props.componentAngles The absolute angle (in radians) at which each component is placed.
 * @param props.sectorAngles The angular span (in radians) from each component's placement angle to the next.
 * @param props.totalParts The totalParts invariant (ADR-0002).
 * @param props.radius The radius of the circle on which the components are placed.
 * @param props.outerRadius The outer radius of the background sector, if overridden. Defaults to radius.
 * @param props.largestComponentLayout The largest layout of any component in the circle.
 * @param props.centerComponentLayout The layout of the center component.
 * @param props.strokeWidth The width of the sector's outline.
 * @returns The resolved angular span and canvas size/center.
 */
export function resolveBgGeometry({
  index,
  componentAngles,
  sectorAngles,
  totalParts = sectorAngles.length,
  radius,
  outerRadius,
  largestComponentLayout,
  centerComponentLayout,
  strokeWidth = 0,
}: BgGeometryInput): BgGeometry {
  const count = sectorAngles.length;
  const isCompleteCircle = totalParts === count;
  const angle = componentAngles[index]!;
  const nextGap = sectorAngles[index]!;
  const hasPrevNeighbor = isCompleteCircle || index > 0;
  const hasNextNeighbor = isCompleteCircle || index < count - 1;
  const prevGap = hasPrevNeighbor
    ? sectorAngles[(index - 1 + count) % count]!
    : 0;
  const startAngleInRadians = hasPrevNeighbor ? angle - prevGap / 2 : angle;
  const endAngleInRadians = hasNextNeighbor
    ? angle + nextGap / 2
    : angle + nextGap;

  const diameter = (outerRadius ?? radius) * 2;
  const width =
    diameter + largestComponentLayout.width - centerComponentLayout.width / 2;
  const height =
    diameter + largestComponentLayout.height - centerComponentLayout.height / 2;
  // Subtracting the center component can leave less room than the sector
  // itself needs when the center is much wider than the markers, so never
  // go below the sector's diameter plus its outline.
  const size = Math.max(width, height, diameter + strokeWidth);

  return {
    startAngleInRadians,
    endAngleInRadians,
    size,
    center: { x: size / 2, y: size / 2 },
  };
}

/**
 * The properties for creating an SVG path of a circle.
 */
type CirclePathProps = {
  radius: number;
  startAngle: number;
  endAngle: number;
  isClockwise?: boolean;
  center?: Point;
};

/**
 * Creates an SVG path for a sector of a circle based on the provided properties.
 * The path is created using the format:
 * M cx cy L startPoint.x startPoint.y A radius radius 0 largeArcFlag sweepFlag endPoint.x endPoint.y Z
 * @param props The properties of the sector.
 * @param props.radius The radius of the sector.
 * @param props.startAngle The angle at which the sector starts. The value needs to be in radians.
 * @param props.endAngle The angle at which the sector ends. The value needs to be in radians.
 * @param props.isClockwise Whether the sector is drawn in a clockwise direction or not. The default value is true.
 * @param props.center The center point of the circle on which the sector is drawn. The default value is { x: 0, y: 0 }.
 * @param props.center.x The x-coordinate of the center point.
 * @param props.center.y The y-coordinate of the center point.
 * @returns The SVG path for the sector.
 */
export function getSectorPath({
  radius,
  startAngle,
  endAngle,
  isClockwise = true,
  center: { x: cx, y: cy } = { x: 0, y: 0 },
}: CirclePathProps): string {
  const { startPoint, arc } = getArc({
    radius,
    startAngle,
    endAngle,
    isClockwise,
    center: { x: cx, y: cy },
  });

  return [
    'M',
    cx,
    cy,
    'L',
    startPoint.x + cx,
    startPoint.y + cy,
    'A',
    ...arc,
    'Z',
  ].join(' ');
}

/**
 * Creates an SVG path for an annular sector (donut slice) bounded by an outer
 * and inner radius. When innerRadius is 0 or negative the result is identical
 * to getSectorPath.
 * @param props The properties of the annular sector.
 * @param props.radius The outer radius of the annular sector.
 * @param props.innerRadius The inner radius of the annular sector.
 * @param props.startAngle The angle at which the annular sector starts. The value needs to be in radians.
 * @param props.endAngle The angle at which the annular sector ends. The value needs to be in radians.
 * @param props.isClockwise Whether the annular sector is drawn in a clockwise direction or not. The default value is true.
 * @param props.center The center point of the circle on which the annular sector is drawn. The default value is { x: 0, y: 0 }.
 * @param props.center.x The x-coordinate of the center point.
 * @param props.center.y The y-coordinate of the center point.
 * @returns The SVG path for the annular sector.
 */
export function getDonutSectorPath({
  radius,
  innerRadius,
  startAngle,
  endAngle,
  isClockwise = true,
  center: { x: cx, y: cy } = { x: 0, y: 0 },
}: CirclePathProps & { innerRadius: number }): string {
  if (innerRadius <= 0) {
    return getSectorPath({
      radius,
      startAngle,
      endAngle,
      isClockwise,
      center: { x: cx, y: cy },
    });
  }

  const { startPoint: outerStart, arc: outerArc } = getArc({
    radius,
    startAngle,
    endAngle,
    isClockwise,
    center: { x: cx, y: cy },
  });

  // Reverse: inner arc goes endAngle→startAngle in opposite winding
  const { startPoint: innerEnd, arc: innerArc } = getArc({
    radius: innerRadius,
    startAngle: endAngle,
    endAngle: startAngle,
    isClockwise: !isClockwise,
    center: { x: cx, y: cy },
  });

  return [
    'M',
    outerStart.x + cx,
    outerStart.y + cy,
    'A',
    ...outerArc,
    'L',
    innerEnd.x + cx,
    innerEnd.y + cy,
    'A',
    ...innerArc,
    'Z',
  ].join(' ');
}

/**
 * Creates the parameters for an SVG arc based on the provided properties.
 * The parameters are created in the format:
 * [
 *     radius for x-axis,
 *     radius for y-axis,
 *     rotation,
 *     largeArcFlag,
 *     sweepFlag,
 *     x coordinate of the end point,
 *     y coordinate of the end point
 * ]
 * @param params The properties for creating an SVG arc.
 * @param params.radius The radius of the arc.
 * @param params.startAngle The angle at which the arc starts, in radians.
 * @param params.endAngle The angle at which the arc ends, in radians.
 * @param params.isClockwise Whether the arc is drawn in a clockwise direction
 * or not. The default value is true.
 * @param params.center The center point of the circle on which the arc is drawn.
 * The default value is { x: 0, y: 0 }.
 * @param params.center.x The x-coordinate of the center point.
 * @param params.center.y The y-coordinate of the center point.
 * @returns An object containing the start point and the arc parameters for the SVG path.
 */
function getArc({
  radius,
  startAngle,
  endAngle,
  isClockwise = true,
  center: { x: cx, y: cy } = { x: 0, y: 0 },
}: CirclePathProps): { startPoint: Point; arc: number[] } {
  const startPoint = pointOnCircle({ radius, radians: startAngle });
  const endPoint = pointOnCircle({ radius, radians: endAngle });

  return {
    startPoint,
    arc: [
      radius,
      radius,
      0,
      Math.abs(endAngle - startAngle) >= Math.PI ? 1 : 0,
      isClockwise ? 1 : 0,
      endPoint.x + cx,
      endPoint.y + cy,
    ],
  };
}
