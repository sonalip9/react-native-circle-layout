import { nearestEquivalentAngle } from '../../utils/circle';

const turn = 2 * Math.PI;

describe('nearestEquivalentAngle', () => {
  it.each([
    ['keeps an angle already within half a turn', 1, 0.5, 1],
    ['goes back past 0 instead of forward a turn', turn - 0.2, 0, -0.2],
    [
      'goes forward past 2π instead of back a turn',
      0.1,
      turn - 0.1,
      turn + 0.1,
    ],
    ['follows a reference several turns away', 1, 3 * turn, 3 * turn + 1],
  ])('%s', (_, angle, reference, expected) => {
    expect(nearestEquivalentAngle(angle, reference)).toBeCloseTo(expected);
  });
});
