import type { ViewStyle } from 'react-native';

import type { Layout } from '../types';

/**
 * Finds the largest width and the largest height among the given layouts.
 * The two can come from different layouts.
 * @param layouts The measured layouts, with `undefined` for a slot that
 * hasn't been measured yet.
 * @returns The largest width and height, or zero for no layouts.
 */
export function getLargestLayout(
  layouts: readonly (Layout | undefined)[]
): Layout {
  return layouts.reduce<Layout>(
    (largest, layout) =>
      layout === undefined
        ? largest
        : {
            width: Math.max(largest.width, layout.width),
            height: Math.max(largest.height, layout.height),
          },
    { width: 0, height: 0 }
  );
}

/**
 * Whether two layouts have the same width and height.
 * @param a The first layout.
 * @param b The second layout.
 * @returns True when the sizes match.
 */
export function isSameLayout(a: Layout | undefined, b: Layout): boolean {
  return a !== undefined && a.width === b.width && a.height === b.height;
}

/**
 * Keeps the previous layout object when the size hasn't changed, so a state
 * setter given the result skips the re-render.
 * @param previous The layout held in state.
 * @param next The newly measured layout.
 * @returns `previous` when the sizes match, otherwise `next`'s size.
 */
export function keepLayoutIfSame(previous: Layout, next: Layout): Layout {
  return isSameLayout(previous, next)
    ? previous
    : { width: next.width, height: next.height };
}

/**
 * The size and alignment of the layout's outer container.
 */
export type ContainerLayout = {
  minWidth: number;
  minHeight: number;
  justifyContent: 'center' | 'flex-end';
};

/**
 * Works out how large the outer container must be to fit the circle and its
 * largest component, and how to align the circle inside it. A sweep of at
 * least half a turn needs the whole diameter and is centred; a smaller one
 * needs one radius and sits at the bottom.
 * @param input The circle's radius, its sweep and the largest component layout.
 * @param input.radius The radius of the circle.
 * @param input.sweepAngle The sweep of the circle, in radians.
 * @param input.largestComponentLayout The largest width and height of any component.
 * @returns The container's minimum size and its vertical alignment.
 */
export function getContainerLayout({
  radius,
  sweepAngle,
  largestComponentLayout,
}: {
  radius: number;
  sweepAngle: number;
  largestComponentLayout: Layout;
}): ContainerLayout {
  const isHalfTurnOrMore = sweepAngle >= Math.PI;
  const circleSize = isHalfTurnOrMore ? 2 * radius : radius;
  return {
    minWidth: circleSize + largestComponentLayout.width,
    minHeight: circleSize + largestComponentLayout.height,
    justifyContent: isHalfTurnOrMore ? 'center' : 'flex-end',
  };
}

/**
 * The touch and screen reader props for an element that can be hidden.
 */
export type HiddenElementProps = {
  pointerEvents: NonNullable<ViewStyle['pointerEvents']>;
  accessibilityElementsHidden: boolean;
  importantForAccessibility: 'auto' | 'no-hide-descendants';
};

/**
 * Hidden elements only fade to opacity 0, so without these props they would
 * still take touches and be read by screen readers.
 * @param isVisible Whether the element is visible.
 * @param visiblePointerEvents How the element takes touches while visible.
 * @returns Props that block touches and screen readers while hidden.
 */
export function hiddenElementProps(
  isVisible: boolean,
  visiblePointerEvents: HiddenElementProps['pointerEvents'] = 'auto'
): HiddenElementProps {
  return {
    pointerEvents: isVisible ? visiblePointerEvents : 'none',
    accessibilityElementsHidden: !isVisible,
    importantForAccessibility: isVisible ? 'auto' : 'no-hide-descendants',
  };
}
