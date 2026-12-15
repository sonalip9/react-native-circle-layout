import { resolveBgConfig, resolveValue } from '../../utils/bgConfig';
import { normalizeSweepAngle } from '../../utils/circle';

describe('resolveValue', () => {
  it('returns a single value for every index', () => {
    expect(resolveValue(5, 3)).toBe(5);
  });

  it('picks the entry of an array by index', () => {
    expect(resolveValue([1, 2, 3], 1)).toBe(2);
  });

  it('calls a function with the index', () => {
    expect(resolveValue((i: number) => i * 10, 2)).toBe(20);
  });

  it('returns undefined when no value is given', () => {
    expect(resolveValue<number>(undefined, 0)).toBeUndefined();
  });
});

describe('resolveBgConfig', () => {
  it('resolves every per-sector value for one index', () => {
    const onSectorPress = jest.fn();
    expect(
      resolveBgConfig(
        {
          color: ['red', 'blue'],
          strokeColor: (i) => (i ? 'black' : 'white'),
          strokeWidth: 2,
          innerRadius: [5, 6],
          outerRadius: 50,
          selectedIndex: 1,
          expandedOuterRadius: 70,
          onSectorPress,
        },
        1
      )
    ).toEqual({
      color: 'blue',
      strokeColor: 'black',
      strokeWidth: 2,
      innerRadius: 6,
      outerRadius: 50,
      selectedIndex: 1,
      expandedOuterRadius: 70,
      onSectorPress,
    });
  });
});

describe('normalizeSweepAngle', () => {
  it.each([
    [Math.PI, Math.PI],
    [3 * Math.PI, Math.PI],
    [2 * Math.PI, 2 * Math.PI],
    [4 * Math.PI, 2 * Math.PI],
    [-Math.PI, -Math.PI],
  ])('maps %s to %s', (input, expected) => {
    expect(normalizeSweepAngle(input)).toBeCloseTo(expected);
  });
});
