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
  const [layouts, setLayouts] = React.useState<(Layout | undefined)[]>([]);
  const count = components.length;

  useEffect(() => {
    // Entries past `count` belong to removed components, so they are left out
    // here instead of being trimmed with another state update.
    const largest = getLargestLayout(layouts.slice(0, count));
    setLargestComponentLayout((previous) =>
      keepLayoutIfSame(previous, largest)
    );
  }, [layouts, count, setLargestComponentLayout]);

  /**
   * One stable callback for every component, so a component whose props
   * haven't changed skips re-rendering when another one resizes.
   */
  const handleComponentLayout = useCallback((index: number, layout: Layout) => {
    setLayouts((previous) => {
      if (isSameLayout(previous[index], layout)) return previous;
      // Sizes can arrive out of order, leaving `undefined` in earlier slots.
      const next = [...previous];
      next[index] = { width: layout.width, height: layout.height };
      return next;
    });
  }, []);

  const { componentAngles, sectorAngles } = use(CircleLayoutContext);

  return components.map((component, index) => {
    const angle = componentAngles[index]!;
    return (
      <CircleLayoutComponent
        component={component}
        index={index}
        // eslint-disable-next-line @eslint-react/no-array-index-key -- This is a stable index as the order of the components will not change.
        key={`Component-${index}`}
        radians={angle}
        count={count}
        sectorAngle={sectorAngles[index]!}
        onLayout={handleComponentLayout}
        centerComponentLayout={centerComponentLayout}
      />
    );
  });
}

export default CircleLayoutArray;
