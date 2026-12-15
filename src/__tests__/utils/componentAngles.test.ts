import { computeComponentAngles } from '../../utils/circle';

const TWO_PI = 2 * Math.PI;

describe('computeComponentAngles', () => {
  it('spreads components evenly round a full circle', () => {
    const result = computeComponentAngles({
      count: 4,
      sweepAngle: TWO_PI,
      startAngle: 0,
    });

    expect(result.isCompleteCircle).toBe(true);
    expect(result.totalParts).toBe(4);
    expect(result.sectorAngles).toEqual([
      Math.PI / 2,
      Math.PI / 2,
      Math.PI / 2,
      Math.PI / 2,
    ]);
    expect(result.componentAngles).toEqual([
      0,
      Math.PI / 2,
      Math.PI,
      (3 * Math.PI) / 2,
    ]);
  });

  it('puts the first and last components on the ends of a partial sweep', () => {
    const result = computeComponentAngles({
      count: 3,
      sweepAngle: Math.PI,
      startAngle: Math.PI / 2,
    });

    expect(result.isCompleteCircle).toBe(false);
    expect(result.totalParts).toBe(2);
    expect(result.componentAngles).toEqual([
      Math.PI / 2,
      Math.PI,
      (3 * Math.PI) / 2,
    ]);
  });

  it('keeps angles past a full turn unwrapped', () => {
    const { componentAngles } = computeComponentAngles({
      count: 4,
      sweepAngle: TWO_PI,
      startAngle: (3 * Math.PI) / 2,
    });

    expect(componentAngles[3]).toBeCloseTo(3 * Math.PI);
  });

  it('gives weighted sectors in proportion to their weights', () => {
    const { sectorAngles, componentAngles } = computeComponentAngles({
      count: 3,
      sweepAngle: TWO_PI,
      startAngle: 0,
      weights: [1, 2, 1],
    });

    expect(sectorAngles).toEqual([Math.PI / 2, Math.PI, Math.PI / 2]);
    expect(componentAngles).toEqual([0, Math.PI / 2, (3 * Math.PI) / 2]);
  });

  it('ends a weighted partial sweep exactly on the last component', () => {
    const { componentAngles } = computeComponentAngles({
      count: 3,
      sweepAngle: Math.PI,
      startAngle: 0,
      weights: [1, 1, 2],
    });

    expect(componentAngles[0]).toBe(0);
    expect(componentAngles[2]).toBeCloseTo(Math.PI);
  });

  it('ignores weights whose length does not match the count', () => {
    const { sectorAngles } = computeComponentAngles({
      count: 2,
      sweepAngle: TWO_PI,
      startAngle: 0,
      weights: [1, 2, 3],
    });

    expect(sectorAngles).toEqual([Math.PI, Math.PI]);
  });

  it('returns empty lists for no components', () => {
    const result = computeComponentAngles({
      count: 0,
      sweepAngle: TWO_PI,
      startAngle: 0,
    });

    expect(result.sectorAngles).toEqual([]);
    expect(result.componentAngles).toEqual([]);
  });
});
