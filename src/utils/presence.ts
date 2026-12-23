import { isValidElement, type ReactNode } from 'react';

import { AnimationType, type AnimationProps } from '../types';
import type { AnimationDriver } from '../animation/types';

const keyOf = (item: ReactNode): string | null =>
  isValidElement(item) ? item.key : null;

/**
 * Works out which item each entry of `components` is, so that it can be
 * followed across renders: by its element's `key`, or by its index without
 * one. Repeats of a key are numbered, so every id is unique.
 * @param components The components of the layout.
 * @returns One id per component.
 */
export function getItemIds(components: readonly ReactNode[]): string[] {
  const seen = new Map<string, number>();
  return components.map((component, index) => {
    const key = keyOf(component);
    if (key === null) return `i:${index}`;
    const occurrence = seen.get(key) ?? 0;
    seen.set(key, occurrence + 1);
    return `k:${occurrence}:${key}`;
  });
}

/**
 * Lists the keys that more than one component uses.
 * @param components The components of the layout.
 * @returns Each repeated key once.
 */
export function getDuplicateKeys(components: readonly ReactNode[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const key of components.map(keyOf)) {
    if (key === null) continue;
    if (seen.has(key)) duplicates.add(key);
    seen.add(key);
  }
  return [...duplicates];
}

/**
 * An item that is rendered: one of the current items, or a removed one that
 * is still animating out.
 */
export type PresenceEntry<T> = {
  id: string;
  /** For a removed item, the value it last had. */
  value: T;
  exiting: boolean;
  /**
   * Its place among the items added or removed together. Undefined for items
   * that have been there from the start, which follow the layout's own order.
   */
  turn?: number | undefined;
};

/**
 * Works out what to render after the items change.
 * @param previous What was rendered before.
 * @param next The current items, in order.
 * @param retain Whether removed items stay, to animate out.
 * @returns The removed items first, so they are drawn underneath, then the
 * current ones.
 */
export function mergePresence<T>(
  previous: readonly PresenceEntry<T>[],
  next: readonly { id: string; value: T }[],
  retain: boolean
): PresenceEntry<T>[] {
  const before = new Map(previous.map((entry) => [entry.id, entry]));
  const current = new Set(next.map(({ id }) => id));

  let removed = 0;
  const exiting = retain
    ? previous
        .filter(({ id }) => !current.has(id))
        .map((entry) =>
          entry.exiting ? entry : { ...entry, exiting: true, turn: removed++ }
        )
    : [];

  let added = 0;
  const present = next.map(({ id, value }) => {
    const entry = before.get(id);
    // The first items of a layout aren't additions to it. One that comes back
    // while exiting is.
    const turn =
      entry && !entry.exiting
        ? entry.turn
        : previous.length > 0
          ? added++
          : undefined;
    return { id, value, exiting: false, turn };
  });

  return [...exiting, ...present];
}

const has = <D extends AnimationDriver>(
  animationProps: AnimationProps<D> | undefined,
  types: AnimationType[]
): boolean =>
  types.some((type) => animationProps?.animationConfigs[type] !== undefined);

/**
 * Whether a removed item has an exit to play. It stays at its angle, so a
 * CIRCULAR config alone gives it none.
 * @param animationProps The layout's animation props.
 * @returns Whether to keep the item while it animates out.
 */
export function animatesItemExit<D extends AnimationDriver>(
  animationProps: AnimationProps<D> | undefined
): boolean {
  return has(animationProps, [AnimationType.OPACITY, AnimationType.LINEAR]);
}

/**
 * Whether a removed sector has an exit to play that can be seen. Without a
 * layout animation the remaining sectors cover it at once.
 * @param animationProps The layout's animation props.
 * @returns Whether to keep the sector while it animates out.
 */
export function animatesSectorExit<D extends AnimationDriver>(
  animationProps: AnimationProps<D> | undefined
): boolean {
  return (
    animationProps?.layoutAnimationConfig !== undefined &&
    has(animationProps, Object.values(AnimationType))
  );
}
