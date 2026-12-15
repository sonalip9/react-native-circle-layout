import { use, useLayoutEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { CircleLayoutContext } from './CircleLayoutContext';
import { VisibilityContext } from './VisibilityContext';
import { useCombinedAnimation } from './hooks';
import { circleComponentStyles } from './styles';
import type { ComponentProps, Layout } from './types';
import { pointOnCircle, pointOnCircleAnimated } from './utils';

/**
 * A component that positions one component in the circle layout.
 * @param props  The properties passed to the component
 * @param props.component The component to be displayed.
 * @param props.index The position of the component in the circle layout.
 * @param props.radians The angle at which this component will be placed on the circle.
 * @param props.onLayout The function that is called when the layout of the component
 * is calculated. The event passed to the function contains the layout values of the component
 * which can be used to calculate the position of the component on the circle.
 * @param props.centerComponentLayout The layout of the center component which is used to
 * calculate the position of the components on the circle.
 * @returns A component that is placed at a point on the circle.
 */
export const CircleLayoutComponent = ({
  component,
  index,
  radians,
  onLayout,
  centerComponentLayout,
}: ComponentProps) => {
  const { animationDriver: driver } = use(CircleLayoutContext);
  const isVisible = use(VisibilityContext);

  /* eslint-disable react-hooks/static-components, @eslint-react/static-components -- AnimatedView is memoized on `driver` (a dynamic, pluggable prop), not a module-level constant, so it's necessarily defined inside the component; its identity stays stable across renders as long as `driver` doesn't change. */
  const AnimatedView = useMemo(
    () => driver.createAnimatedComponent(View),
    [driver]
  );

  const [layout, setLayout] = useState<Layout>({
    width: 0,
    height: 0,
  });
  const {
    hideComponent,
    showComponent,
    opacityValue: opacity,
    radiansValue,
    radiusValue,
  } = useCombinedAnimation({ index, radians });

  // The position of the component.
  // This is animated if either linear or circular animation config is passed.
  // Memoized on the underlying value identities (not just their current
  // number/AnimatedNode shape): drivers whose `interpolate`/`multiply` build
  // a derived node by registering a listener (e.g. a custom Reanimated
  // driver backed by `addListener`) would otherwise register a fresh,
  // never-cleaned-up listener on every render this component takes for any
  // reason, compounding JS-thread work over time. RN Animated's own driver
  // builds cheap listener-free graph nodes, so it was fine calling this
  // unmemoized — but the driver interface makes no such guarantee.
  const position = useMemo(
    () =>
      typeof radiansValue === 'number' && typeof radiusValue === 'number'
        ? pointOnCircle({ radians: radiansValue, radius: radiusValue })
        : pointOnCircleAnimated({
            driver,
            radians: radiansValue,
            radius: radiusValue,
          }),
    [driver, radiansValue, radiusValue]
  );

  useLayoutEffect(() => {
    if (isVisible) {
      showComponent();
    } else {
      hideComponent();
    }
  }, [hideComponent, isVisible, showComponent]);

  // Same leak concern as `position` above: memoized on the actual inputs,
  // not recomputed on every unrelated re-render.
  const translateX = useMemo(
    () =>
      driver.multiply(
        driver.subtract(
          position.x,
          (layout.width - centerComponentLayout.width) / 2
        ),
        -1
      ) as number,
    [driver, position.x, layout.width, centerComponentLayout.width]
  );
  const translateY = useMemo(
    () =>
      driver.multiply(
        driver.subtract(
          position.y,
          (layout.height - centerComponentLayout.height) / 2
        ),
        -1
      ) as number,
    [driver, position.y, layout.height, centerComponentLayout.height]
  );

  return (
    <AnimatedView
      style={[
        circleComponentStyles.componentContainer,
        {
          opacity: opacity as number,
          transform: [{ translateX }, { translateY }],
        },
      ]}
      // Hidden components only fade to opacity 0, so without these they
      // would still take touches and be read by screen readers.
      pointerEvents={isVisible ? 'auto' : 'none'}
      accessibilityElementsHidden={!isVisible}
      importantForAccessibility={isVisible ? 'auto' : 'no-hide-descendants'}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setLayout({ width, height });
        onLayout?.(event);
      }}
    >
      {component}
    </AnimatedView>
  );
  /* eslint-enable react-hooks/static-components, @eslint-react/static-components -- end of the driver-dependent animated component region (see disable comment above AnimatedView). */
};
