import { use } from 'react';

import { CircleLayoutItemContext } from '../CircleLayoutItemContext';
import type { CircleLayoutItem } from '../types';

/**
 * Tells a component where the circle layout placed it, for example to label it
 * or turn it to face outwards. Call it in a component rendered inside one of
 * the layout's `components`, not in the component that builds that array.
 *
 * To point an item's top away from the center, rotate it by
 * `angle - Math.PI / 2`; to point its right side outwards, by `angle + Math.PI`.
 * @returns The item's placement, or `null` outside a circle layout's
 * `components`, including in its `centerComponent`.
 */
export function useCircleLayoutItem(): CircleLayoutItem | null {
  return use(CircleLayoutItemContext);
}
