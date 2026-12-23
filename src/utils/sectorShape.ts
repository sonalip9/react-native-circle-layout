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
