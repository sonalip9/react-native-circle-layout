import { withFunction } from '../../utils/animation';

describe('withFunction', () => {
  it('generates ranges by applying callback at each step', () => {
    const callback = (value: number) => value * 2;
    const interpolationConfig = {
      startValue: 0,
      endValue: 10,
      totalIterations: 5,
    };

    const result = withFunction(callback, interpolationConfig);

    expect(result.inputRange).toEqual([0, 2, 4, 6, 8, 10]);
    expect(result.outputRange).toEqual([0, 4, 8, 12, 16, 20]);
  });

  it('uses default interpolationConfig (0→1, 50 steps) when config omitted', () => {
    const callback = (value: number) => value * 2;

    const result = withFunction(callback);

    expect(result.inputRange).toEqual([
      0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 0.14, 0.16, 0.18, 0.2, 0.22, 0.24,
      0.26, 0.28, 0.3, 0.32, 0.34, 0.36, 0.38, 0.4, 0.42, 0.44, 0.46, 0.48, 0.5,
      0.52, 0.54, 0.56, 0.58, 0.6, 0.62, 0.64, 0.66, 0.68, 0.7, 0.72, 0.74,
      0.76, 0.78, 0.8, 0.82, 0.84, 0.86, 0.88, 0.9, 0.92, 0.94, 0.96, 0.98, 1,
    ]);
    expect(result.outputRange).toEqual([
      0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.24, 0.28, 0.32, 0.36, 0.4, 0.44, 0.48,
      0.52, 0.56, 0.6, 0.64, 0.68, 0.72, 0.76, 0.8, 0.84, 0.88, 0.92, 0.96, 1,
      1.04, 1.08, 1.12, 1.16, 1.2, 1.24, 1.28, 1.32, 1.36, 1.4, 1.44, 1.48,
      1.52, 1.56, 1.6, 1.64, 1.68, 1.72, 1.76, 1.8, 1.84, 1.88, 1.92, 1.96, 2,
    ]);
  });

  it('returns empty ranges when totalIterations is 0', () => {
    const callback = (value: number) => value * 2;
    const interpolationConfig = {
      startValue: 0,
      endValue: 10,
      totalIterations: 0,
    };

    const result = withFunction(callback, interpolationConfig);

    expect(result.inputRange).toEqual([]);
    expect(result.outputRange).toEqual([]);
  });

  it('generates descending ranges when startValue > endValue', () => {
    const callback = (value: number) => value * 2;
    const interpolationConfig = {
      startValue: 10,
      endValue: 0,
      totalIterations: 5,
    };

    const result = withFunction(callback, interpolationConfig);

    expect(result.inputRange).toEqual([10, 8, 6, 4, 2, 0]);
    expect(result.outputRange).toEqual([20, 16, 12, 8, 4, 0]);
  });

  it('throws when totalIterations is negative', () => {
    const callback = (value: number) => value * 2;
    const interpolationConfig = {
      startValue: 0,
      endValue: 10,
      totalIterations: -5,
    };

    expect(() => withFunction(callback, interpolationConfig)).toThrow(
      new Error('totalIterations cannot be negative')
    );
  });

  it('generates ranges spanning negative to positive values', () => {
    const callback = (value: number) => value * 2;
    const interpolationConfig = {
      startValue: -10,
      endValue: 10,
      totalIterations: 5,
    };

    const result = withFunction(callback, interpolationConfig);

    expect(result.inputRange).toEqual([-10, -6, -2, 2, 6, 10]);
    expect(result.outputRange).toEqual([-20, -12, -4, 4, 12, 20]);
  });

  describe('edge cases', () => {
    it('produces constant ranges when startValue equals endValue', () => {
      const callback = (value: number) => value * 2;
      const result = withFunction(callback, {
        startValue: 5,
        endValue: 5,
        totalIterations: 3,
      });
      expect(result.inputRange).toEqual([5, 5, 5, 5]);
      expect(result.outputRange).toEqual([10, 10, 10, 10]);
    });

    it('produces exactly two points when totalIterations is 1', () => {
      const callback = (value: number) => value * 3;
      const result = withFunction(callback, {
        startValue: 0,
        endValue: 6,
        totalIterations: 1,
      });
      expect(result.inputRange).toEqual([0, 6]);
      expect(result.outputRange).toEqual([0, 18]);
    });

    it('handles callback returning Infinity without throwing', () => {
      const result = withFunction(() => Infinity, {
        startValue: 0,
        endValue: 1,
        totalIterations: 2,
      });
      expect(result.outputRange).toEqual([Infinity, Infinity, Infinity]);
    });

    it('handles callback returning NaN without throwing', () => {
      const result = withFunction(() => NaN, {
        startValue: 0,
        endValue: 1,
        totalIterations: 2,
      });
      expect(result.outputRange.every((v) => isNaN(v))).toBe(true);
    });

    it('handles fractional startValue and endValue', () => {
      const callback = (value: number) => value;
      const result = withFunction(callback, {
        startValue: 0.1,
        endValue: 0.3,
        totalIterations: 2,
      });
      expect(result.inputRange[0]).toBeCloseTo(0.1);
      expect(result.inputRange[2]).toBeCloseTo(0.3);
    });

    it('produces array of correct length when totalIterations is large', () => {
      const result = withFunction((v) => v, {
        startValue: 0,
        endValue: 1,
        totalIterations: 1000,
      });
      expect(result.inputRange).toHaveLength(1001);
      expect(result.outputRange).toHaveLength(1001);
    });
  });

  describe('breakpoints', () => {
    it('adds a sample on each side of a breakpoint so a step stays sharp', () => {
      const result = withFunction((v) => (v >= 0.5 ? 1 : 0), {
        startValue: 0,
        endValue: 1,
        totalIterations: 3,
        breakpoints: [0.5],
      });

      expect(result.inputRange).toEqual([0, 1 / 3, 0.5, 0.5, 2 / 3, 1]);
      expect(result.outputRange).toEqual([0, 0, 0, 1, 1, 1]);
    });

    it('handles several breakpoints, including one on a sample', () => {
      const result = withFunction((v) => Math.floor(v * 4), {
        startValue: 0,
        endValue: 1,
        totalIterations: 2,
        breakpoints: [0.75, 0.5],
      });

      expect(result.inputRange).toEqual([0, 0.5, 0.5, 0.75, 0.75, 1]);
      expect(result.outputRange).toEqual([0, 1, 2, 2, 3, 4]);
    });

    it('ignores breakpoints outside the range', () => {
      const result = withFunction((v) => v, {
        startValue: 0,
        endValue: 1,
        totalIterations: 2,
        breakpoints: [-1, 2],
      });

      expect(result.inputRange).toEqual([0, 0.5, 1]);
    });
  });
});
