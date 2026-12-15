import type { AnimatedNode, AnimationDriver } from './types';

/**
 * Passes a driver's animated node to a prop typed as a plain number or
 * string.
 *
 * A component made with `driver.createAnimatedComponent` accepts animated
 * nodes wherever a number or string goes, but keeps the wrapped component's
 * prop types. The driver in context can be any animation library, so its
 * node type is unknown here. This is the one place that bridges the two, so
 * the cast isn't repeated at every animated prop.
 * @param value An animated node or a plain value.
 * @returns The same value, typed as the plain prop type.
 */
export function asAnimatedProp<T extends number | string>(
  value: AnimatedNode<AnimationDriver> | T
): T {
  return value as T;
}
