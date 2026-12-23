import { use, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { type StyleProp, type ViewStyle, Animated, View } from 'react-native';
import CircleLayoutArray from './CircleLayoutArray';
import { CircleLayoutItemContext } from './CircleLayoutItemContext';
import type { BgConfig, CircleLayoutRef, Layout } from './types';
import React from 'react';
import { Bg } from './Bg';
import { CircleLayoutContext } from './CircleLayoutContext';
import { useImperativeVisibility } from './hooks';
import { useHeldMax } from './hooks/useHeldMax';
import { resolveBgConfig } from './utils/bgConfig';
import { getContainerLayout, keepLayoutIfSame } from './utils/layout';
import { createTransitionTracker } from './utils/transitionTracker';
import { TransitionContext } from './TransitionContext';
import { VisibilityContext } from './VisibilityContext';
import { loadSvg, warnMissingSvg } from './svg';

/**
 * The content of the CircleLayout component. This is separated from the main
 * CircleLayout component to avoid unnecessary re-renders of the entire component
 * when the layout of the components is calculated. It sizes the container and
 * places the background, the components and the center component in it.
 * @param props The properties passed to the component
 * @param props.radius The radius of the circle on which the components will be placed.
 * @param props.components The list of components to be placed in the circle layout.
 * @param props.centerComponent The component to be placed at the center of the circle layout.
 * @param props.containerStyle The styling of the entire component's container.
 * @param props.centerComponentContainerStyle The styling of the center component's container.
 * @param props.bgConfig The configuration for the background of the circle layout.
 * @param props.sweepAngle The distance in radians to be covered from the starting point. The
 * value needs to be in radians.
 * @param props.visible Declarative visibility control. When defined, overrides imperative ref API.
 * @param props.onShowEnd Called once every component and sector has finished entering.
 * @param props.onHideEnd Called once every component and sector has finished exiting.
 * @param props.ref The ref that is used to expose the show and hide function of the
 * component to parent components.
 * @returns The content of the CircleLayout component which contains the
 * background and the components to be placed in the circle layout.
 * @see CircleLayout
 */
export function CircleLayoutContent({
  radius,
  components,
  centerComponent,
  containerStyle,
  centerComponentContainerStyle,
  sweepAngle,
  bgConfig,
  visible,
  onShowEnd,
  onHideEnd,
  ref,
}: {
  radius: number;
  components: React.ReactNode[];
  centerComponent?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle> | undefined;
  centerComponentContainerStyle?: StyleProp<ViewStyle> | undefined;
  sweepAngle: number;
  bgConfig?: BgConfig;
  visible?: boolean;
  onShowEnd?: (() => void) | undefined;
  onHideEnd?: (() => void) | undefined;
} & React.RefAttributes<CircleLayoutRef>) {
  const componentVisible = useImperativeVisibility(visible, ref);

  const [tracker] = useState(createTransitionTracker);
  // No dependencies, so the listener always calls the latest callbacks. This
  // runs after every element's own layout effect, so by now each one that is
  // going to animate has said so.
  useLayoutEffect(() => {
    const unlisten = tracker.listen((shown) =>
      (shown ? onShowEnd : onHideEnd)?.()
    );
    tracker.request(componentVisible);
    tracker.flush();
    return unlisten;
  });

  const [largestComponentLayout, setLargestComponentLayout] = useState<Layout>({
    height: 0,
    width: 0,
  });
  const [centerComponentLayout, setCenterComponentLayout] = useState<Layout>({
    width: 0,
    height: 0,
  });

  const svg = bgConfig ? loadSvg() : null;
  const missingSvg = bgConfig !== undefined && svg === null;
  useEffect(() => {
    if (missingSvg) warnMissingSvg();
  }, [missingSvg]);

  // While a layout animation shrinks the circle, the container keeps the
  // larger size.
  const {
    animationDriver: driver,
    animationProps,
    rotation,
  } = use(CircleLayoutContext);
  const config = animationProps?.layoutAnimationConfig;
  const heldRadius = useHeldMax({ value: radius, driver, config });
  const heldSweepAngle = useHeldMax({ value: sweepAngle, driver, config });
  // A layout that can turn may put a component anywhere on the circle.
  const reservedSweepAngle = rotation ? 2 * Math.PI : heldSweepAngle;
  const containerLayout = useMemo(
    () =>
      getContainerLayout({
        radius: heldRadius,
        sweepAngle: reservedSweepAngle,
        largestComponentLayout,
      }),
    [largestComponentLayout, heldRadius, reservedSweepAngle]
  );

  return (
    <View style={[containerLayout, { alignItems: 'center' }, containerStyle]}>
      <VisibilityContext value={componentVisible}>
        <TransitionContext value={tracker}>
          <View>
            {svg &&
              bgConfig &&
              components.map((_, index) => (
                <Bg
                  key={index}
                  svg={svg}
                  index={index}
                  largestComponentLayout={largestComponentLayout}
                  centerComponentLayout={centerComponentLayout}
                  radius={radius}
                  {...resolveBgConfig(bgConfig, index)}
                />
              ))}
            {/* The list of components to be shown in the circle. */}
            <CircleLayoutArray
              components={components}
              setLargestComponentLayout={setLargestComponentLayout}
              centerComponentLayout={centerComponentLayout}
            />
            {/* Not one of the items, even when this layout is nested in one. */}
            <CircleLayoutItemContext value={null}>
              <Animated.View
                style={[centerComponentContainerStyle]}
                onLayout={(event) => {
                  const measured = event.nativeEvent.layout;
                  setCenterComponentLayout((previous) =>
                    keepLayoutIfSame(previous, measured)
                  );
                }}
              >
                {centerComponent}
              </Animated.View>
            </CircleLayoutItemContext>
          </View>
        </TransitionContext>
      </VisibilityContext>
    </View>
  );
}
