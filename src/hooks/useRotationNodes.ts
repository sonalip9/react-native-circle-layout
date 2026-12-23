import { useLayoutEffect, useMemo } from 'react';

import type { AnimatedNode, AnimationDriver } from '../animation/types';
import { getRotationNodes } from '../utils/rotation';

/**
 * The `rotate` values for a layout's `rotation`, built once per layout rather
 * than once per component, since a driver may register a listener for every
 * derived node.
 *
 * A number is kept in one value of the driver that is set when the number
 * changes. A view that is already driven natively picks that up, but not a new
 * node put in its place.
 * @param driver The driver the layout animates with.
 * @param rotation The rotation, a number, an animated node or undefined.
 * @returns The rotation and its opposite, or undefined without a rotation.
 */
export function useRotationNodes<D extends AnimationDriver>(
  driver: D,
  rotation: AnimatedNode<D> | number | undefined
) {
  const isNumber = typeof rotation === 'number';
  const ownValue = useMemo(
    () => (isNumber ? (driver.createValue(0) as AnimatedNode<D>) : undefined),
    [driver, isNumber]
  );

  useLayoutEffect(() => {
    if (ownValue !== undefined && typeof rotation === 'number') {
      driver.setValue(ownValue, rotation);
    }
  }, [driver, ownValue, rotation]);

  const node = typeof rotation === 'number' ? ownValue : rotation;
  return useMemo(
    () => (node === undefined ? undefined : getRotationNodes(driver, node)),
    [driver, node]
  );
}
