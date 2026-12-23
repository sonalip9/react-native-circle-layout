import type { AnimatedNode, AnimationDriver } from '../animation/types';

const FULL_TURN = 2 * Math.PI;

/**
 * A layout's rotation as `rotate` style values, as nodes of its driver.
 */
export type RotationNodes<D extends AnimationDriver = AnimationDriver> = {
  /** Turns by the rotation. */
  turn: AnimatedNode<D>;
  /** Turns back by the same amount, to keep an item upright. */
  counterTurn: AnimatedNode<D>;
};

/**
 * Turns a rotation in radians into the `rotate` values the layout styles its
 * components and sectors with.
 * @param driver The driver the rotation belongs to.
 * @param rotation The rotation, as an animated node.
 * @returns The rotation and its opposite.
 */
export function getRotationNodes<D extends AnimationDriver>(
  driver: D,
  rotation: AnimatedNode<D>
): RotationNodes<D> {
  // A straight line through one turn. A driver extends it in both directions,
  // so an angle outside the turn needs no wrapping.
  const toStyle = (sign: 1 | -1) =>
    driver.interpolate(rotation, (radians) => `${sign * radians}rad`, {
      startValue: 0,
      endValue: FULL_TURN,
      totalIterations: 1,
    }) as AnimatedNode<D>;
  return { turn: toStyle(1), counterTurn: toStyle(-1) };
}

/**
 * The `transform` steps that carry an item round the centre of the circle by
 * the layout's rotation.
 * @param input Where the item sits and how the layout is turned.
 * @param input.anchor The offset that puts the item's middle on the centre.
 * @param input.anchor.x The horizontal offset.
 * @param input.anchor.y The vertical offset.
 * @param input.position The item's point on the circle, before rotation.
 * @param input.position.x The point's x, a number or a node.
 * @param input.position.y The point's y, a number or a node.
 * @param input.nodes The rotation, from {@link getRotationNodes}.
 * @param input.nodes.turn Turns by the rotation.
 * @param input.nodes.counterTurn Turns back by the same amount.
 * @param input.rotateItems Whether the item turns too, or stays upright.
 * @returns The steps, in style order.
 */
export function getItemTransform<TPosition, TRotation>({
  anchor,
  position,
  nodes,
  rotateItems,
}: {
  anchor: { x: number; y: number };
  position: { x: TPosition; y: TPosition };
  nodes: { turn: TRotation; counterTurn: TRotation };
  rotateItems: boolean;
}) {
  return [
    { translateX: anchor.x },
    { translateY: anchor.y },
    { rotate: nodes.turn },
    { translateX: position.x },
    { translateY: position.y },
    ...(rotateItems ? [] : [{ rotate: nodes.counterTurn }]),
  ];
}

/**
 * A number as a node of the driver, for a `transform` that also holds animated
 * ones. React Native rebuilds a natively driven transform only when its nodes
 * change, so a plain number beside them would keep its first value on the
 * device.
 * @param driver The driver that animates the rest of the transform.
 * @param value A number, or a node, which is returned as part of a new one.
 * @returns A node that is new whenever the value is.
 */
export function toNode<D extends AnimationDriver>(
  driver: D,
  value: AnimatedNode<D> | number
): AnimatedNode<D> {
  return driver.subtract(value, 0) as AnimatedNode<D>;
}
