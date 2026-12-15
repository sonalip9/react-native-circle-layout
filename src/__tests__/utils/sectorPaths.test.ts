import { getDonutSectorPath } from '../../utils/circle';

const largeArcFlags = (path: string) => {
  const tokens = path.split(' ');
  return tokens
    .map((token, i) => (token === 'A' ? Number(tokens[i + 4]) : NaN))
    .filter((n) => !Number.isNaN(n));
};

describe('getDonutSectorPath large-arc flags', () => {
  it('uses the large arc for both edges of a donut sector over half a turn', () => {
    const path = getDonutSectorPath({
      radius: 50,
      innerRadius: 20,
      startAngle: 0,
      endAngle: (3 * Math.PI) / 2,
    });

    expect(largeArcFlags(path)).toEqual([1, 1]);
  });

  it('uses the small arc for both edges of a donut sector under half a turn', () => {
    const path = getDonutSectorPath({
      radius: 50,
      innerRadius: 20,
      startAngle: 0,
      endAngle: Math.PI / 2,
    });

    expect(largeArcFlags(path)).toEqual([0, 0]);
  });
});
