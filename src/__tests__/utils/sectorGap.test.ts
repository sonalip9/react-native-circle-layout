import {
  getSectorBounds,
  getSectorTrim,
  trimSector,
} from '../../utils/sectorShape';

const third = (2 * Math.PI) / 3;
const ring = {
  componentAngles: [0, third, 2 * third],
  sectorAngles: [third, third, third],
  totalParts: 3,
};

describe('getSectorBounds', () => {
  it('centres a sector on its marker, with a neighbour on both sides', () => {
    expect(getSectorBounds({ index: 1, ...ring })).toEqual({
      startAngle: third / 2,
      endAngle: (third * 3) / 2,
      hasPreviousNeighbor: true,
      hasNextNeighbor: true,
    });
  });

  it('has no neighbour outside the two ends of a partial arc', () => {
    const arc = { ...ring, totalParts: 2 };

    expect(getSectorBounds({ index: 0, ...arc }).hasPreviousNeighbor).toBe(
      false
    );
    expect(getSectorBounds({ index: 2, ...arc }).hasNextNeighbor).toBe(false);
  });
});

describe('getSectorTrim', () => {
  const both = { hasPreviousNeighbor: true, hasNextNeighbor: true };

  it('takes half the gap from each edge shared with a neighbour', () => {
    expect(getSectorTrim(0.2, both)).toEqual({ start: 0.1, end: 0.1 });
  });

  it('leaves the outer end of a partial arc alone', () => {
    expect(getSectorTrim(0.2, { ...both, hasPreviousNeighbor: false })).toEqual(
      { start: 0, end: 0.1 }
    );
    expect(getSectorTrim(0.2, { ...both, hasNextNeighbor: false })).toEqual({
      start: 0.1,
      end: 0,
    });
  });
});

describe('trimSector', () => {
  const trim = { start: 0.1, end: 0.1 };

  it('moves each edge inwards', () => {
    const result = trimSector(1, 2, trim);

    expect(result.startAngle).toBeCloseTo(1.1);
    expect(result.endAngle).toBeCloseTo(1.9);
  });

  it('moves each edge inwards when the angles run backwards', () => {
    const result = trimSector(2, 1, trim);

    expect(result.startAngle).toBeCloseTo(1.9);
    expect(result.endAngle).toBeCloseTo(1.1);
  });

  it('collapses a sector narrower than the gap instead of inverting it', () => {
    const result = trimSector(1, 1.1, trim);

    expect(result.startAngle).toBeCloseTo(1.05);
    expect(result.endAngle).toBeCloseTo(1.05);
  });

  it('returns the angles untouched without a trim', () => {
    expect(trimSector(1, 2, { start: 0, end: 0 })).toEqual({
      startAngle: 1,
      endAngle: 2,
    });
  });
});
