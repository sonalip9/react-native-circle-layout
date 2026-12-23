import { StyleSheet } from 'react-native';

type Placement = { x: number; y: number; opacity: number | undefined };

/** An element as a testing-library query returns it. */
type RenderedElement = { parent: { props: { style?: unknown } } | null };

/**
 * Reads where a placed component sits from the host view that wraps it.
 * The wrapper is translated to the point on the circle (offset by half the
 * difference between the component's and the center's sizes), so the point is
 * the translation when both sizes are zero.
 * @param child An element rendered inside a placed component.
 * @returns The point the component sits on and its opacity.
 */
export function readPlacement(child: RenderedElement): Placement {
  const host = child.parent!;
  const style = StyleSheet.flatten(
    host.props.style as Parameters<typeof StyleSheet.flatten>[0]
  ) as {
    opacity?: number;
    transform?: { translateX?: number; translateY?: number }[];
  };
  const translateX = style.transform?.find((t) => 'translateX' in t)
    ?.translateX as number;
  const translateY = style.transform?.find((t) => 'translateY' in t)
    ?.translateY as number;
  return { x: translateX, y: translateY, opacity: style.opacity };
}

/**
 * The point at `radians` on a circle of `radius`, in screen coordinates.
 * Worked out here, not with `pointOnCircle`, so tests check the library
 * against an independent definition: 0 is left, angles increase clockwise.
 * @param radius The circle's radius.
 * @param radians The angle, in radians.
 * @returns The x and y of the point.
 */
export function pointAt(radius: number, radians: number) {
  return { x: -radius * Math.cos(radians), y: -radius * Math.sin(radians) };
}

/**
 * Asserts that a placed component sits at the given point.
 * @param child An element rendered inside a placed component.
 * @param expected The expected point.
 * @param expected.x The expected x.
 * @param expected.y The expected y.
 */
export function expectPlacedAt(
  child: RenderedElement,
  expected: { x: number; y: number }
) {
  const { x, y } = readPlacement(child);
  expect(x).toBeCloseTo(expected.x, 5);
  expect(y).toBeCloseTo(expected.y, 5);
}

/** One entry of a React Native `transform` style. */
type TransformStep = {
  translateX?: unknown;
  translateY?: unknown;
  rotate?: unknown;
};

/**
 * Applies a `transform` style the way React Native does, to find where the
 * element's middle ends up and how far the element is turned. This is worked
 * out here so tests check the order of the steps, not just their values.
 * @param transform The transform steps, in style order.
 * @returns The offset of the element's middle and its turn, in radians.
 */
export function composeTransform(transform: readonly object[]) {
  let x = 0;
  let y = 0;
  let angle = 0;
  for (const step of transform as readonly TransformStep[]) {
    if (step.rotate !== undefined) {
      angle += parseFloat(step.rotate as string);
      continue;
    }
    const dx = (step.translateX as number | undefined) ?? 0;
    const dy = (step.translateY as number | undefined) ?? 0;
    x += dx * Math.cos(angle) - dy * Math.sin(angle);
    y += dx * Math.sin(angle) + dy * Math.cos(angle);
  }
  return { x, y, angle };
}

/**
 * The `transform` style of the view that wraps a placed component.
 * @param child An element rendered inside a placed component.
 * @returns The transform steps.
 */
export function readTransform(child: RenderedElement): object[] {
  const style = StyleSheet.flatten(
    child.parent!.props.style as Parameters<typeof StyleSheet.flatten>[0]
  ) as { transform?: object[] };
  return style.transform ?? [];
}
