import { Animated } from 'react-native';

import { rnAnimatedDriver } from '../../animation/rnAnimatedDriver';
import {
  getArcPath,
  getSectorPath,
  pointOnCircle,
  pointOnCircleAnimated,
  resolveBgGeometry,
} from '../../utils/circle';

const expectListenerValue = (
  animatedValue: Animated.Value | Animated.AnimatedInterpolation<number>,
  expectedValue: number
) => {
  animatedValue.addListener(({ value }) => {
    expect(value).toBeCloseTo(expectedValue);
  });
};

/**
 * Splits an SVG path string into tokens, parsing numeric tokens to numbers.
 * @param path The SVG path string to parse.
 * @returns An array of path tokens, where numeric tokens are converted to numbers.
 * This allows for easier assertions on the structure and values of the path in tests.
 */
const parsePathTokens = (path: string): (string | number)[] =>
  path.split(' ').map((token) => {
    const num = Number(token);
    return Number.isNaN(num) ? token : num;
  });

describe('pointOnCircle', () => {
  it('returns (radius, 0) when radians is 0', () => {
    const result = pointOnCircle({ radius: 5, radians: 0 });

    expect(result.x).toBeCloseTo(5);
    expect(result.y).toBeCloseTo(0);
  });

  it('returns (0, radius) when radians is π/2', () => {
    const result = pointOnCircle({ radius: 1, radians: Math.PI / 2 });

    expect(result.x).toBeCloseTo(0);
    expect(result.y).toBeCloseTo(1);
  });

  it('returns (-radius, 0) when radians is π', () => {
    const result = pointOnCircle({ radius: 3, radians: Math.PI });

    expect(result.x).toBeCloseTo(-3);
    expect(result.y).toBeCloseTo(0);
  });

  describe('edge cases', () => {
    it('returns (radius, 0) when radians is exactly 2π (full rotation)', () => {
      const result = pointOnCircle({ radius: 5, radians: 2 * Math.PI });
      expect(result.x).toBeCloseTo(5);
      expect(result.y).toBeCloseTo(0);
    });

    it('returns same result as π when radians is 3π (trig wraps > 2π naturally)', () => {
      const full = pointOnCircle({ radius: 3, radians: 3 * Math.PI });
      const wrapped = pointOnCircle({ radius: 3, radians: Math.PI });
      expect(full.x).toBeCloseTo(wrapped.x as number);
      expect(full.y).toBeCloseTo(wrapped.y as number);
    });

    it('returns (0, −radius) when radians is negative (−π/2)', () => {
      const result = pointOnCircle({ radius: 1, radians: -Math.PI / 2 });
      expect(result.x).toBeCloseTo(0);
      expect(result.y).toBeCloseTo(-1);
    });

    it('returns (0, 0) for any angle when radius is 0', () => {
      const result = pointOnCircle({ radius: 0, radians: Math.PI / 3 });
      expect(result.x).toBeCloseTo(0);
      expect(result.y).toBeCloseTo(0);
    });

    it('handles fractional radius', () => {
      const result = pointOnCircle({ radius: 0.5, radians: 0 });
      expect(result.x).toBeCloseTo(0.5);
      expect(result.y).toBeCloseTo(0);
    });

    it('handles negative radius — flips coordinate sign', () => {
      const result = pointOnCircle({ radius: -3, radians: 0 });
      expect(result.x).toBeCloseTo(-3);
      expect(result.y).toBeCloseTo(0);
    });
  });
});

describe('pointOnCircleAnimated', () => {
  it('interpolates x and y when radius is Animated.Value', () => {
    const result = pointOnCircleAnimated({
      driver: rnAnimatedDriver,
      radius: new Animated.Value(2),
      radians: Math.PI / 4,
    });

    expectListenerValue(
      result.x as Animated.AnimatedInterpolation<number>,
      1.414
    );
    expectListenerValue(
      result.y as Animated.AnimatedInterpolation<number>,
      1.414
    );
  });

  it('interpolates x and y when radians is Animated.Value', () => {
    const result = pointOnCircleAnimated({
      driver: rnAnimatedDriver,
      radius: 4,
      radians: new Animated.Value(Math.PI / 3),
    });

    expectListenerValue(result.x as Animated.AnimatedInterpolation<number>, 2);
    expectListenerValue(
      result.y as Animated.AnimatedInterpolation<number>,
      3.464
    );
  });

  it.each([
    ['above 2π', 3 * Math.PI],
    ['just below 4π', 4 * Math.PI - 0.3],
  ])('places an animated angle %s on the circle', (_label, radians) => {
    const result = pointOnCircleAnimated({
      driver: rnAnimatedDriver,
      radius: 10,
      radians: new Animated.Value(radians),
    });
    const read = (node: unknown) =>
      (node as { __getValue: () => number }).__getValue();

    expect(read(result.x)).toBeCloseTo(10 * Math.cos(radians), 1);
    expect(read(result.y)).toBeCloseTo(10 * Math.sin(radians), 1);
  });

  it('interpolates x and y when both radius and radians are Animated.Value', () => {
    const result = pointOnCircleAnimated({
      driver: rnAnimatedDriver,
      radius: new Animated.Value(2),
      radians: new Animated.Value(Math.PI / 6),
    });

    expectListenerValue(result.x as Animated.AnimatedInterpolation<number>, 1);
    expectListenerValue(
      result.y as Animated.AnimatedInterpolation<number>,
      1.732
    );
  });

  describe('edge cases', () => {
    it('does not throw when Animated.Value radians exceeds 2π (extrapolates)', () => {
      expect(() =>
        pointOnCircleAnimated({
          driver: rnAnimatedDriver,
          radius: 1,
          radians: new Animated.Value(3 * Math.PI),
        })
      ).not.toThrow();
    });

    it('does not throw when Animated.Value radians is negative (extrapolates)', () => {
      expect(() =>
        pointOnCircleAnimated({
          driver: rnAnimatedDriver,
          radius: 1,
          radians: new Animated.Value(-Math.PI / 2),
        })
      ).not.toThrow();
    });

    it('does not throw when Animated.Value radius is 0', () => {
      expect(() =>
        pointOnCircleAnimated({
          driver: rnAnimatedDriver,
          radius: new Animated.Value(0),
          radians: Math.PI / 4,
        })
      ).not.toThrow();
    });
  });
});

describe('getSectorPath', () => {
  it('builds a clockwise quarter-circle sector path from 0 to π/2', () => {
    const tokens = parsePathTokens(
      getSectorPath({ radius: 1, startAngle: 0, endAngle: Math.PI / 2 })
    );

    expect(tokens[0]).toBe('M');
    expect(tokens[1]).toBeCloseTo(0); // cx
    expect(tokens[2]).toBeCloseTo(0); // cy
    expect(tokens[3]).toBe('L');
    expect(tokens[4]).toBeCloseTo(-1); // startPoint.x
    expect(tokens[5]).toBeCloseTo(0); // startPoint.y
    expect(tokens[6]).toBe('A');
    expect(tokens[7]).toBe(1); // rx
    expect(tokens[8]).toBe(1); // ry
    expect(tokens[9]).toBe(0); // x-axis-rotation
    expect(tokens[10]).toBe(0); // large-arc-flag (sweep < π)
    expect(tokens[11]).toBe(1); // sweep-flag (clockwise)
    expect(tokens[12]).toBeCloseTo(0); // -endPoint.x + cx
    expect(tokens[13]).toBeCloseTo(-1); // -endPoint.y + cy
  });

  it('sets sweep-flag to 0 when isClockwise is false', () => {
    const tokens = parsePathTokens(
      getSectorPath({
        radius: 1,
        startAngle: 0,
        endAngle: Math.PI / 2,
        isClockwise: false,
      })
    );

    expect(tokens[11]).toBe(0);
  });

  it('sets large-arc-flag to 1 when the angular sweep is >= π', () => {
    const tokens = parsePathTokens(
      getSectorPath({ radius: 1, startAngle: 0, endAngle: Math.PI })
    );

    expect(tokens[10]).toBe(1);
  });

  it('sets large-arc-flag to 0 when the angular sweep is < π', () => {
    const tokens = parsePathTokens(
      getSectorPath({ radius: 1, startAngle: 0, endAngle: Math.PI / 4 })
    );

    expect(tokens[10]).toBe(0);
  });

  it('offsets the path by the given center', () => {
    const tokens = parsePathTokens(
      getSectorPath({
        radius: 2,
        startAngle: 0,
        endAngle: Math.PI / 2,
        center: { x: 5, y: -3 },
      })
    );

    expect(tokens[1]).toBeCloseTo(5); // cx
    expect(tokens[2]).toBeCloseTo(-3); // cy
    expect(tokens[4]).toBeCloseTo(-2 + 5); // startPoint.x (offset by center)
    expect(tokens[5]).toBeCloseTo(0 + -3); // startPoint.y (offset by center)
    expect(tokens[12]).toBeCloseTo(-0 + 5); // -endPoint.x + cx
    expect(tokens[13]).toBeCloseTo(-2 + -3); // -endPoint.y + cy
  });
});

describe('getArcPath', () => {
  it('builds a clockwise quarter-circle arc path from 0 to π/2', () => {
    const tokens = parsePathTokens(
      getArcPath({ radius: 1, startAngle: 0, endAngle: Math.PI / 2 })
    );

    expect(tokens[0]).toBe('M');
    expect(tokens[1]).toBeCloseTo(-1); // -startPoint.x + cx
    expect(tokens[2]).toBeCloseTo(0); // -startPoint.y + cy
    expect(tokens[3]).toBe('A');
    expect(tokens[4]).toBe(1); // rx
    expect(tokens[5]).toBe(1); // ry
    expect(tokens[6]).toBe(0); // x-axis-rotation
    expect(tokens[7]).toBe(0); // large-arc-flag (sweep < π)
    expect(tokens[8]).toBe(1); // sweep-flag (clockwise)
    expect(tokens[9]).toBeCloseTo(0); // -endPoint.x + cx
    expect(tokens[10]).toBeCloseTo(-1); // -endPoint.y + cy
  });

  it('sets sweep-flag to 0 when isClockwise is false', () => {
    const tokens = parsePathTokens(
      getArcPath({
        radius: 1,
        startAngle: 0,
        endAngle: Math.PI / 2,
        isClockwise: false,
      })
    );

    expect(tokens[8]).toBe(0);
  });

  it('sets large-arc-flag to 1 when the angular sweep is >= π', () => {
    const tokens = parsePathTokens(
      getArcPath({ radius: 1, startAngle: 0, endAngle: Math.PI })
    );

    expect(tokens[7]).toBe(1);
  });

  it('sets large-arc-flag to 0 when the angular sweep is < π', () => {
    const tokens = parsePathTokens(
      getArcPath({ radius: 1, startAngle: 0, endAngle: Math.PI / 4 })
    );

    expect(tokens[7]).toBe(0);
  });

  it('offsets the path by the given center', () => {
    const tokens = parsePathTokens(
      getArcPath({
        radius: 2,
        startAngle: 0,
        endAngle: Math.PI / 2,
        center: { x: 5, y: -3 },
      })
    );

    expect(tokens[1]).toBeCloseTo(-2 + 5); // -startPoint.x + cx
    expect(tokens[2]).toBeCloseTo(-0 + -3); // -startPoint.y + cy
    expect(tokens[9]).toBeCloseTo(-0 + 5); // -endPoint.x + cx
    expect(tokens[10]).toBeCloseTo(-2 + -3); // -endPoint.y + cy
  });
});

describe('resolveBgGeometry', () => {
  const zeroLayout = { width: 0, height: 0 };

  it('centers the wedge on its own marker, splitting the gap to each neighbor', () => {
    const result = resolveBgGeometry({
      index: 1,
      componentAngles: [0, Math.PI / 2, Math.PI],
      sectorAngles: [Math.PI / 2, Math.PI / 2, Math.PI],
      radius: 100,
      minComponentLayout: zeroLayout,
      centerComponentLayout: zeroLayout,
    });

    // marker at PI/2, prevGap and nextGap both PI/2: boundary sits at the
    // midpoint on each side of the marker.
    expect(result.startAngleInRadians).toBeCloseTo(Math.PI / 4);
    expect(result.endAngleInRadians).toBeCloseTo((3 * Math.PI) / 4);
  });

  it('stays gapless across unequal neighboring sectors, including the wrap', () => {
    // 3 markers, unequal sectors: index 0's "previous" neighbor is index 2
    // (the wrap), with a different gap than its "next" neighbor at index 1.
    const componentAngles = [0, Math.PI / 2, Math.PI];
    const sectorAngles = [Math.PI / 2, Math.PI / 2, Math.PI];

    const wedge0 = resolveBgGeometry({
      index: 0,
      componentAngles,
      sectorAngles,
      radius: 100,
      minComponentLayout: zeroLayout,
      centerComponentLayout: zeroLayout,
    });
    const wedge2 = resolveBgGeometry({
      index: 2,
      componentAngles,
      sectorAngles,
      radius: 100,
      minComponentLayout: zeroLayout,
      centerComponentLayout: zeroLayout,
    });

    // wedge0's start boundary (wrapping back past marker 2) matches
    // wedge2's end boundary exactly.
    expect(wedge0.startAngleInRadians).toBeCloseTo(
      wedge2.endAngleInRadians - 2 * Math.PI
    );
  });

  it('uses radius * 2 as the canvas size when outerRadius is not provided and layouts are zero', () => {
    const result = resolveBgGeometry({
      index: 0,
      componentAngles: [0],
      sectorAngles: [2 * Math.PI],
      radius: 50,
      minComponentLayout: zeroLayout,
      centerComponentLayout: zeroLayout,
    });

    expect(result.size).toBeCloseTo(100);
    expect(result.center).toEqual({ x: 50, y: 50 });
  });

  it('uses outerRadius over radius when provided', () => {
    const result = resolveBgGeometry({
      index: 0,
      componentAngles: [0],
      sectorAngles: [2 * Math.PI],
      radius: 50,
      outerRadius: 80,
      minComponentLayout: zeroLayout,
      centerComponentLayout: zeroLayout,
    });

    expect(result.size).toBeCloseTo(160);
  });

  it('grows the canvas to fit minComponentLayout', () => {
    const result = resolveBgGeometry({
      index: 0,
      componentAngles: [0],
      sectorAngles: [2 * Math.PI],
      radius: 50,
      minComponentLayout: { width: 40, height: 10 },
      centerComponentLayout: zeroLayout,
    });

    // diameter (100) + minComponentLayout.width (40) = 140, taller than the height branch
    expect(result.size).toBeCloseTo(140);
  });

  it('shrinks the canvas by half of centerComponentLayout', () => {
    const result = resolveBgGeometry({
      index: 0,
      componentAngles: [0],
      sectorAngles: [2 * Math.PI],
      radius: 50,
      minComponentLayout: { width: 40, height: 40 },
      centerComponentLayout: { width: 20, height: 20 },
    });

    // diameter (100) + minComponentLayout (40) - centerComponentLayout / 2 (10) = 130
    expect(result.size).toBeCloseTo(130);
  });

  it('never makes the canvas smaller than the sector', () => {
    // A center component much wider than the markers used to shrink the
    // canvas below the circle's diameter and clip the outer ring.
    const result = resolveBgGeometry({
      index: 0,
      componentAngles: [0],
      sectorAngles: [2 * Math.PI],
      radius: 100,
      minComponentLayout: { width: 20, height: 20 },
      centerComponentLayout: { width: 200, height: 200 },
    });

    expect(result.size).toBeCloseTo(200);
  });

  it('leaves room for the stroke around the sector', () => {
    const result = resolveBgGeometry({
      index: 0,
      componentAngles: [0],
      sectorAngles: [2 * Math.PI],
      radius: 50,
      minComponentLayout: zeroLayout,
      centerComponentLayout: zeroLayout,
      strokeWidth: 4,
    });

    expect(result.size).toBeCloseTo(104);
  });

  it('picks the larger of the width/height branches for a square canvas', () => {
    const result = resolveBgGeometry({
      index: 0,
      componentAngles: [0],
      sectorAngles: [2 * Math.PI],
      radius: 10,
      minComponentLayout: { width: 5, height: 200 },
      centerComponentLayout: zeroLayout,
    });

    // width branch: 20 + 5 = 25, height branch: 20 + 200 = 220
    expect(result.size).toBeCloseTo(220);
  });

  it('centers the canvas at size/2, size/2', () => {
    const result = resolveBgGeometry({
      index: 0,
      componentAngles: [0],
      sectorAngles: [2 * Math.PI],
      radius: 30,
      minComponentLayout: zeroLayout,
      centerComponentLayout: zeroLayout,
    });

    expect(result.center).toEqual({
      x: result.size / 2,
      y: result.size / 2,
    });
  });
});
