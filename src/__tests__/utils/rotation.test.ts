import { Animated } from 'react-native';

import { composeTransform, pointAt } from '../../__fixtures__/placement';
import { rnAnimatedDriver as driver } from '../../animation/rnAnimatedDriver';
import { getItemTransform, getRotationNodes } from '../../utils/rotation';

const read = (node: unknown) =>
  (node as { __getValue: () => string }).__getValue();

const resolved = (rotation: number) => {
  const nodes = getRotationNodes(driver, new Animated.Value(rotation));
  return { turn: read(nodes.turn), counterTurn: read(nodes.counterTurn) };
};

describe('getRotationNodes', () => {
  it.each([0, 1, -1, 7, -20])(
    'follows an animated value at %s radians, inside one turn or not',
    (radians) => {
      const value = new Animated.Value(0);
      const { turn, counterTurn } = getRotationNodes(driver, value);

      value.setValue(radians);

      expect(parseFloat(read(turn))).toBeCloseTo(radians, 5);
      expect(parseFloat(read(counterTurn))).toBeCloseTo(-radians, 5);
    }
  );

  it('follows a derived node', () => {
    const value = new Animated.Value(2);
    const { turn } = getRotationNodes(driver, Animated.multiply(value, 0.5));

    expect(parseFloat(read(turn))).toBeCloseTo(1, 5);
  });
});

describe('getItemTransform', () => {
  const anchor = { x: 7, y: -3 };

  it.each([
    [0, 1],
    [Math.PI / 3, -2],
    [4, 9],
  ])(
    'moves an item at angle %s by %s radians round the centre, upright',
    (angle, rotation) => {
      const placed = composeTransform(
        getItemTransform({
          anchor,
          position: pointAt(100, angle),
          nodes: resolved(rotation),
          rotateItems: false,
        })
      );
      const expected = pointAt(100, angle + rotation);

      expect(placed.x).toBeCloseTo(anchor.x + expected.x, 5);
      expect(placed.y).toBeCloseTo(anchor.y + expected.y, 5);
      expect(placed.angle).toBeCloseTo(0, 5);
    }
  );

  it('turns the item with the ring when rotateItems is set', () => {
    const placed = composeTransform(
      getItemTransform({
        anchor,
        position: pointAt(100, 0),
        nodes: resolved(1),
        rotateItems: true,
      })
    );

    expect(placed.angle).toBeCloseTo(1, 5);
    expect(placed.x).toBeCloseTo(anchor.x + pointAt(100, 1).x, 5);
  });
});
