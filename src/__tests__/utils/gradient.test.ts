import type { SectorGradient } from '../../types';
import {
  getGradientShape,
  isSameGradient,
  validateGradient,
} from '../../utils/gradient';

const stops = [
  { offset: 0, color: 'red' },
  { offset: 1, color: 'blue', opacity: 0.5 },
];
const circle = { center: { x: 110, y: 110 }, outerRadius: 100 };

describe('getGradientShape', () => {
  it('runs a linear gradient from left to right across the ring', () => {
    const shape = getGradientShape(
      { type: 'linear', stops },
      { ...circle, innerRadius: 0 }
    );

    expect(shape).toMatchObject({ type: 'linear', stops });
    if (shape.type !== 'linear') throw new Error('expected linear');
    expect(shape.x1).toBeCloseTo(10);
    expect(shape.x2).toBeCloseTo(210);
    expect(shape.y1).toBeCloseTo(110);
    expect(shape.y2).toBeCloseTo(110);
  });

  it('starts a linear gradient on the side of the ring at its angle', () => {
    const shape = getGradientShape(
      { type: 'linear', angle: Math.PI / 2, stops },
      { ...circle, innerRadius: 0 }
    );

    if (shape.type !== 'linear') throw new Error('expected linear');
    expect(shape.y1).toBeCloseTo(10);
    expect(shape.y2).toBeCloseTo(210);
  });

  it('runs a radial gradient from the inner to the outer radius', () => {
    const shape = getGradientShape(
      { type: 'radial', stops },
      { ...circle, innerRadius: 50 }
    );

    expect(shape).toEqual({
      type: 'radial',
      cx: 110,
      cy: 110,
      r: 100,
      stops: [
        { offset: 0.5, color: 'red' },
        { offset: 1, color: 'blue', opacity: 0.5 },
      ],
    });
  });
});

describe('isSameGradient', () => {
  const gradient: SectorGradient = { type: 'linear', angle: 1, stops };

  it('matches an equal gradient that is a new object', () => {
    expect(
      isSameGradient(gradient, {
        type: 'linear',
        angle: 1,
        stops: stops.map((stop) => ({ ...stop })),
      })
    ).toBe(true);
  });

  it.each<[string, SectorGradient | undefined]>([
    ['is missing', undefined],
    ['is of another type', { type: 'radial', stops }],
    ['has another angle', { type: 'linear', angle: 2, stops }],
    ['has fewer stops', { type: 'linear', angle: 1, stops: [stops[0]!] }],
    [
      'has another colour',
      { type: 'linear', angle: 1, stops: [stops[0]!, stops[0]!] },
    ],
  ])('differs when the other one %s', (_, other) => {
    expect(isSameGradient(gradient, other)).toBe(false);
  });
});

describe('validateGradient', () => {
  it('accepts a usable gradient', () => {
    expect(validateGradient({ type: 'linear', angle: 1, stops })).toEqual([]);
  });

  it.each<[string, unknown, string]>([
    ['type', { type: 'conic', stops }, "'linear' or 'radial'"],
    ['single stop', { type: 'radial', stops: [stops[0]] }, 'at least 2 stops'],
    [
      'offsets out of order',
      { type: 'radial', stops: [stops[1], stops[0]] },
      'ascending',
    ],
    [
      'offset above 1',
      { type: 'radial', stops: [stops[0], { offset: 2, color: 'red' }] },
      'between 0 and 1',
    ],
    [
      'missing colour',
      { type: 'radial', stops: [stops[0], { offset: 1, color: '' }] },
      'color',
    ],
    [
      'opacity',
      {
        type: 'radial',
        stops: [stops[0], { offset: 1, color: 'red', opacity: 2 }],
      },
      'opacity',
    ],
    ['angle', { type: 'linear', angle: NaN, stops }, 'angle'],
  ])('rejects a bad %s', (_, gradient, message) => {
    expect(validateGradient(gradient as SectorGradient).join()).toContain(
      message
    );
  });
});
