import { pointOnCircle } from './circle';

/**
 * Where one sector starts and ends, and whether it has a neighbour on each
 * side. Pure geometry, shared by drawing and validation.
 */
export type SectorBounds = {
  /** The angle at which the sector starts, in radians. */
  startAngle: number;
  /** The angle at which the sector ends, in radians. */
  endAngle: number;
  /** Whether another sector meets this one at its start. */
  hasPreviousNeighbor: boolean;
  /** Whether another sector meets this one at its end. */
  hasNextNeighbor: boolean;
};

/**
 * The angle taken off each edge of a sector, in radians.
 */
export type SectorTrim = {
  /** Taken off the start edge. */
  start: number;
  /** Taken off the end edge. */
  end: number;
};

/**
 * Works out the angular span of one component's sector.
 *
 * The sector is centred on its own marker: its boundary with each neighbour
 * sits at the angular midpoint between the two markers, so sectors stay
 * gapless and overlap-free even when neighbours have different weights
 * (including the wrap from the last index back to index 0).
 *
 * The first and last markers of a partial arc have no real neighbour on their
 * outer side. Wrapping around would borrow the opposite sector's width and
 * either extend past the sweep or leave its true edge uncovered, so those
 * boundaries fall back to the un-centred marker angle instead.
 * @param input The sector's index and the layout's angles.
 * @param input.index The index of the sector's component.
 * @param input.componentAngles The angle at which each component is placed.
 * @param input.sectorAngles The angle from each component to the next.
 * @param input.totalParts The totalParts invariant (ADR-0002).
 * @returns The sector's edges and neighbours.
 */
export function getSectorBounds({
  index,
  componentAngles,
  sectorAngles,
  totalParts = sectorAngles.length,
}: {
  index: number;
  componentAngles: number[];
  sectorAngles: number[];
  totalParts?: number;
}): SectorBounds {
  const count = sectorAngles.length;
  const isCompleteCircle = totalParts === count;
  const angle = componentAngles[index]!;
  const nextSpan = sectorAngles[index]!;
  const hasPreviousNeighbor = isCompleteCircle || index > 0;
  const hasNextNeighbor = isCompleteCircle || index < count - 1;
  const prevSpan = hasPreviousNeighbor
    ? sectorAngles[(index - 1 + count) % count]!
    : 0;
  return {
    startAngle: hasPreviousNeighbor ? angle - prevSpan / 2 : angle,
    endAngle: hasNextNeighbor ? angle + nextSpan / 2 : angle + nextSpan,
    hasPreviousNeighbor,
    hasNextNeighbor,
  };
}

/**
 * Splits a gap between sectors into what each edge of one sector gives up.
 * Only an edge shared with a neighbour is trimmed, so the two ends of a
 * partial arc stay where they are.
 * @param gapAngle The angle between neighbouring sectors, in radians.
 * @param neighbors Which edges of the sector are shared.
 * @param neighbors.hasPreviousNeighbor Whether the start edge is shared.
 * @param neighbors.hasNextNeighbor Whether the end edge is shared.
 * @returns The angle to take off each edge.
 */
export function getSectorTrim(
  gapAngle: number,
  {
    hasPreviousNeighbor,
    hasNextNeighbor,
  }: Pick<SectorBounds, 'hasPreviousNeighbor' | 'hasNextNeighbor'>
): SectorTrim {
  return {
    start: hasPreviousNeighbor ? gapAngle / 2 : 0,
    end: hasNextNeighbor ? gapAngle / 2 : 0,
  };
}

/**
 * Moves a sector's edges inwards. A sector narrower than its trim collapses to
 * zero width instead of turning inside out, so a sweeping sector stays
 * continuous.
 * @param startAngle The angle at which the sector starts, in radians.
 * @param endAngle The angle at which the sector ends, in radians.
 * @param trim The angle to take off each edge.
 * @param trim.start The angle to take off the start edge.
 * @param trim.end The angle to take off the end edge.
 * @returns The trimmed angles.
 */
export function trimSector(
  startAngle: number,
  endAngle: number,
  { start, end }: SectorTrim
): { startAngle: number; endAngle: number } {
  const total = start + end;
  if (total === 0) return { startAngle, endAngle };

  const span = endAngle - startAngle;
  const scale = Math.min(1, Math.abs(span) / total);
  const direction = Math.sign(span);
  return {
    startAngle: startAngle + direction * start * scale,
    endAngle: endAngle - direction * end * scale,
  };
}

// Each circular edge of a rounded sector is drawn in this many arcs, so none
// reaches half a turn. The large-arc flag then stays 0, which matters because
// a flag can't be interpolated, and a full turn still draws.
const EDGE_PIECES = 4;

/**
 * The largest corner radius that fits a sector.
 * @param cornerRadius The corner radius asked for.
 * @param limits What it has to fit.
 * @returns The corner radius to draw.
 */
function fitCorner(cornerRadius: number, ...limits: number[]): number {
  return Math.max(0, Math.min(cornerRadius, ...limits));
}

/**
 * Creates the SVG path of a sector with rounded corners. An `innerRadius`
 * above 0 gives a donut slice with four of them; otherwise it is a pie slice
 * with two, and its point stays sharp.
 *
 * The corners shrink to fit a thin ring or a narrow sector, down to 0, and the
 * path keeps the same commands whatever its size, so it can be interpolated.
 * @param sector The sector to draw.
 * @param sector.radius The outer radius.
 * @param sector.innerRadius The inner radius.
 * @param sector.startAngle The angle at one edge, in radians.
 * @param sector.endAngle The angle at the other edge, in radians.
 * @param sector.cornerRadius The radius of the corners.
 * @param sector.center The center of the circle.
 * @param sector.center.x Its x co-ordinate.
 * @param sector.center.y Its y co-ordinate.
 * @returns The path.
 */
export function getRoundedSectorPath({
  radius,
  innerRadius = 0,
  startAngle,
  endAngle,
  cornerRadius,
  center,
}: {
  radius: number;
  innerRadius?: number;
  startAngle: number;
  endAngle: number;
  cornerRadius: number;
  center: { x: number; y: number };
}): string {
  const from = Math.min(startAngle, endAngle);
  const to = Math.max(startAngle, endAngle);
  const isDonut = innerRadius > 0;
  const halfSpan = Math.sin(Math.min(to - from, Math.PI) / 2);
  const halfThickness = (radius - innerRadius) / 2;

  // A corner is a circle touching one straight edge and one circular edge, so
  // its centre is `asin` of its size over its distance away from that edge.
  const outer = fitCorner(
    cornerRadius,
    halfThickness,
    (radius * halfSpan) / (1 + halfSpan)
  );
  const inner = isDonut
    ? fitCorner(
        cornerRadius,
        halfThickness,
        halfSpan < 1 ? (innerRadius * halfSpan) / (1 - halfSpan) : Infinity
      )
    : 0;
  const offset = (corner: number, distance: number) =>
    distance > 0 ? Math.asin(Math.min(1, corner / distance)) : 0;
  const outerOffset = offset(outer, radius - outer);
  const innerOffset = offset(inner, innerRadius + inner);
  // Where the corners leave the straight edges.
  const outerReach = (radius - outer) * Math.cos(outerOffset);
  const innerReach = (innerRadius + inner) * Math.cos(innerOffset);

  const point = (distance: number, radians: number) => {
    const { x, y } = pointOnCircle({ radius: distance, radians });
    return [x + center.x, y + center.y];
  };
  const arc = (size: number, sweep: 0 | 1, end: number[]) => [
    'A',
    size,
    size,
    0,
    0,
    sweep,
    ...end,
  ];
  const edge = (size: number, a: number, b: number, sweep: 0 | 1) =>
    Array.from({ length: EDGE_PIECES }, (_, i) =>
      arc(size, sweep, point(size, a + ((b - a) * (i + 1)) / EDGE_PIECES))
    ).flat();

  return [
    'M',
    ...(isDonut ? point(innerReach, from) : [center.x, center.y]),
    'L',
    ...point(outerReach, from),
    ...arc(outer, 1, point(radius, from + outerOffset)),
    ...edge(radius, from + outerOffset, to - outerOffset, 1),
    ...arc(outer, 1, point(outerReach, to)),
    ...(isDonut
      ? [
          'L',
          ...point(innerReach, to),
          ...arc(inner, 1, point(innerRadius, to - innerOffset)),
          ...edge(innerRadius, to - innerOffset, from + innerOffset, 0),
          ...arc(inner, 1, point(innerReach, from)),
        ]
      : []),
    'Z',
  ].join(' ');
}
