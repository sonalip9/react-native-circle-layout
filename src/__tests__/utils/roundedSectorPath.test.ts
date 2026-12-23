import { getRoundedSectorPath } from '../../utils/sectorShape';

type Arc = {
  radius: number;
  large: number;
  sweep: number;
  x: number;
  y: number;
};

const arcs = (path: string): Arc[] => {
  const t = path.split(' ');
  return t.flatMap((token, i) =>
    token === 'A'
      ? [
          {
            radius: Number(t[i + 1]),
            large: Number(t[i + 4]),
            sweep: Number(t[i + 5]),
            x: Number(t[i + 6]),
            y: Number(t[i + 7]),
          },
        ]
      : []
  );
};

const commands = (path: string) => path.replace(/[^A-Z]/g, '');

const base = {
  radius: 100,
  innerRadius: 40,
  startAngle: 0,
  endAngle: Math.PI / 2,
  cornerRadius: 10,
  center: { x: 0, y: 0 },
};

/** The corner arcs, which are the ones that aren't on either circle. */
const cornerRadii = (path: string, outer = 100, inner = 40) =>
  arcs(path)
    .map((arc) => arc.radius)
    .filter((r) => r !== outer && r !== inner);

describe('getRoundedSectorPath', () => {
  it('rounds the four corners of a donut slice', () => {
    expect(cornerRadii(getRoundedSectorPath(base))).toEqual([10, 10, 10, 10]);
  });

  it('rounds only the two outer corners of a pie slice', () => {
    const path = getRoundedSectorPath({ ...base, innerRadius: 0 });

    expect(cornerRadii(path)).toEqual([10, 10]);
    expect(path.startsWith('M 0 0 L ')).toBe(true);
  });

  it('draws a pie slice when no inner radius is given', () => {
    const { radius, startAngle, endAngle, cornerRadius, center } = base;
    const pie = { radius, startAngle, endAngle, cornerRadius, center };

    expect(getRoundedSectorPath(pie)).toBe(
      getRoundedSectorPath({ ...base, innerRadius: 0 })
    );
  });

  it('meets each straight edge and the outer circle on the tangent', () => {
    const path = getRoundedSectorPath(base);
    const t = path.split(' ').map(Number);
    // The line up the start edge ends where the first corner begins.
    const from = { x: t[4]!, y: t[5]! };
    const to = arcs(path)[0]!;
    const centreDistance = base.radius - base.cornerRadius;
    const offset = Math.asin(base.cornerRadius / centreDistance);
    const centre = {
      x: -centreDistance * Math.cos(offset),
      y: -centreDistance * Math.sin(offset),
    };

    expect(Math.hypot(from.x - centre.x, from.y - centre.y)).toBeCloseTo(10);
    expect(Math.hypot(to.x - centre.x, to.y - centre.y)).toBeCloseTo(10);
    expect(from.y).toBeCloseTo(0);
    expect(Math.hypot(to.x, to.y)).toBeCloseTo(100);
  });

  it('never needs the large arc, even all the way round', () => {
    const path = getRoundedSectorPath({ ...base, endAngle: 2 * Math.PI });

    expect(arcs(path).every((arc) => arc.large === 0)).toBe(true);
  });

  it('shrinks the corners to half the thickness of the ring', () => {
    const path = getRoundedSectorPath({ ...base, cornerRadius: 500 });

    expect(Math.max(...cornerRadii(path))).toBeLessThanOrEqual(30);
  });

  it('shrinks the corners so both fit in a narrow sector', () => {
    const path = getRoundedSectorPath({ ...base, endAngle: 0.1 });

    for (const radius of cornerRadii(path)) {
      expect(radius).toBeLessThan(10);
    }
  });

  it('draws the same shape when the angles run backwards', () => {
    expect(
      getRoundedSectorPath({
        ...base,
        startAngle: base.endAngle,
        endAngle: base.startAngle,
      })
    ).toBe(getRoundedSectorPath(base));
  });

  it.each([0, 40])(
    'keeps one command sequence with an inner radius of %s',
    (innerRadius) => {
      const shapes = new Set<string>();
      for (const radius of [0, 1, 40, 41, 100]) {
        for (const endAngle of [0, 1e-6, 0.1, Math.PI, 2 * Math.PI]) {
          const path = getRoundedSectorPath({
            ...base,
            radius,
            innerRadius,
            endAngle,
          });
          expect(path).not.toMatch(/NaN|Infinity|undefined/);
          shapes.add(commands(path));
        }
      }

      expect(shapes.size).toBe(1);
    }
  );
});
