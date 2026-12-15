import React, { useCallback, useEffect, use } from 'react';
import { CircleLayoutComponent } from './CircleLayoutComponent';
import { CircleLayoutContext } from './CircleLayoutContext';
import type { Layout } from './types';
import {
  getLargestLayout,
  isSameLayout,
  keepLayoutIfSame,
} from './utils/layout';

/**
 * A component that renders the components in the circle layout. This is used to
 * render the components in the circle layout and is used internally by the
 * CircleLayout component.
 * @param props The properties passed to the component
 * @param props.components The list of components to be placed in the circle layout.
 * @param props.setLargestComponentLayout Receives the largest width and height of
 * the components, which size the layout's container.
 * @param props.centerComponentLayout The layout of the center component which is used
 * to calculate the position of the components on the circle.
 * @returns A component that places the passed components in a circular view.
 */
function CircleLayoutArray({
  components,
  setLargestComponentLayout,
  centerComponentLayout,
}: {
  components: React.ReactNode[];
  setLargestComponentLayout: React.Dispatch<React.SetStateAction<Layout>>;
  centerComponentLayout: Layout;
}) {
  /**
   * Tracks the previous `components.length` so the layout-state resize
   * effect below can compute a diff without depending on componentLayouts
   * itself (which onLayout already grows independently).
   */
  const previousLengthRef = React.useRef(components.length);

  const [componentLayouts, setComponentLayouts] = React.useState<Layout[]>([]);

  useEffect(() => {
    const currentLength = previousLengthRef.current;
    const diff = Math.abs(components.length - currentLength);
    if (currentLength < components.length) {
      // New component added — extend layout state.
      setComponentLayouts((prev) => [
        ...prev,
        ...Array<Layout>(diff).fill({ width: 0, height: 0 }),
      ]);
    } else if (currentLength > components.length) {
      // Component removed — trim layout state.
      setComponentLayouts((prev) => prev.slice(0, components.length));
    }
    previousLengthRef.current = components.length;
  }, [components.length]);

  useEffect(() => {
    const largest = getLargestLayout(componentLayouts);
    setLargestComponentLayout((previous) =>
      keepLayoutIfSame(previous, largest)
    );
  }, [componentLayouts, setLargestComponentLayout]);

  /**
   * One stable callback for every component, so a component whose props
   * haven't changed skips re-rendering when another one resizes.
   */
  const handleComponentLayout = useCallback((index: number, layout: Layout) => {
    setComponentLayouts((previous) => {
      if (isSameLayout(previous[index], layout)) return previous;
      const next = [...previous];
      next[index] = { width: layout.width, height: layout.height };
      return next;
    });
  }, []);

  const { componentAngles } = use(CircleLayoutContext);

  return components.map((component, index) => {
    const angle = componentAngles[index]!;
    return (
      <CircleLayoutComponent
        component={component}
        index={index}
        // eslint-disable-next-line @eslint-react/no-array-index-key -- This is a stable index as the order of the components will not change.
        key={`Component-${index}`}
        radians={angle}
        onLayout={handleComponentLayout}
        centerComponentLayout={centerComponentLayout}
      />
    );
  });
}

export default CircleLayoutArray;
