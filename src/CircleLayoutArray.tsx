import React, { useCallback, useEffect, useMemo, use } from 'react';
import { CircleLayoutComponent } from './CircleLayoutComponent';
import { CircleLayoutContext } from './CircleLayoutContext';
import { usePresence } from './hooks/usePresence';
import type { Layout } from './types';
import { VisibilityContext } from './VisibilityContext';
import {
  getLargestLayout,
  isSameLayout,
  keepLayoutIfSame,
} from './utils/layout';
import { animatesItemExit, getItemIds } from './utils/presence';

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
  const [layouts, setLayouts] = React.useState<Record<string, Layout>>({});
  const { componentAngles, sectorAngles, animationProps } =
    use(CircleLayoutContext);
  const visible = use(VisibilityContext);

  // A removed component keeps the element and place it had.
  const items = useMemo(() => {
    const ids = getItemIds(components);
    return components.map((component, index) => ({
      id: ids[index]!,
      value: {
        component,
        index,
        radians: componentAngles[index]!,
        count: components.length,
        sectorAngle: sectorAngles[index]!,
      },
    }));
  }, [components, componentAngles, sectorAngles]);
  const { entries, remove } = usePresence(
    items,
    visible && animatesItemExit(animationProps)
  );

  useEffect(() => {
    // Sizes of components that have gone are left out here instead of being
    // trimmed with another state update.
    const largest = getLargestLayout(entries.map(({ id }) => layouts[id]));
    setLargestComponentLayout((previous) =>
      keepLayoutIfSame(previous, largest)
    );
  }, [layouts, entries, setLargestComponentLayout]);

  /**
   * One stable callback for every component, so a component whose props
   * haven't changed skips re-rendering when another one resizes.
   */
  const handleComponentLayout = useCallback(
    (id: string | number, layout: Layout) => {
      setLayouts((previous) => {
        if (isSameLayout(previous[id], layout)) return previous;
        return {
          ...previous,
          [id]: { width: layout.width, height: layout.height },
        };
      });
    },
    []
  );

  return entries.map(({ id, value, exiting, turn }) => (
    <CircleLayoutComponent
      key={id}
      {...value}
      id={id}
      exiting={exiting}
      turn={turn}
      onExited={remove}
      onLayout={handleComponentLayout}
      centerComponentLayout={centerComponentLayout}
    />
  ));
}

export default CircleLayoutArray;
