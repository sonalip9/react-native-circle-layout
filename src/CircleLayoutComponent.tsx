import { memo, use, useMemo, useState } from 'react';
import { View } from 'react-native';

import { CircleLayoutContext } from './CircleLayoutContext';
import { CircleLayoutItemContext } from './CircleLayoutItemContext';
import { asAnimatedProp } from './animation/animatedProp';
import { useVisibilityAnimation } from './hooks';
import { circleComponentStyles } from './styles';
import type { ComponentProps, Layout } from './types';
import { pointOnCircle, pointOnCircleAnimated } from './utils';
import { animatedAngleRange, normalizeAngle } from './utils/circle';
import { hiddenElementProps, keepLayoutIfSame } from './utils/layout';
import { getItemTransform, toNode } from './utils/rotation';

/**
 * A component that positions one component in the circle layout.
 * @param props  The properties passed to the component
 * @param props.component The component to be displayed.
 * @param props.index The position of the component in the circle layout.
 * @param props.radians The angle at which this component will be placed on the circle.
 * @param props.count The number of components in the layout.
 * @param props.sectorAngle The angle from this component to the next one.
 * @param props.id Which item this is, across renders.
 * @param props.exiting Whether it has been removed and is animating out.
 * @param props.turn Its place among the components added or removed together.
 * @param props.onExited Called once it has finished animating out.
 * @param props.onLayout Called with the component's id and size whenever its
 * layout is measured.
 * @param props.centerComponentLayout The layout of the center component which is used to
 * calculate the position of the components on the circle.
 * @returns A component that is placed at a point on the circle.
 */
export const CircleLayoutComponent = memo(function PositionedComponent({
  component,
  index,
  radians,
  count,
  sectorAngle,
  id,
  exiting,
  turn,
  onExited,
  onLayout,
  centerComponentLayout,
}: ComponentProps) {
  const {
    animationDriver: driver,
    animationProps,
    rotation,
  } = use(CircleLayoutContext);

  /* eslint-disable @eslint-react/static-components -- AnimatedView is memoized on `driver` (a dynamic, pluggable prop), not a module-level constant, so it's necessarily defined inside the component; its identity stays stable across renders as long as `driver` doesn't change. */
  const AnimatedView = useMemo(
    () => driver.createAnimatedComponent(View),
    [driver]
  );

  const [layout, setLayout] = useState<Layout>({
    width: 0,
    height: 0,
  });
  const {
    isVisible,
    opacityValue: opacity,
    radiansValue,
    radiusValue,
  } = useVisibilityAnimation(
    { index, radians },
    { id, exiting, turn, onExited, inPlace: true }
  );

  // Memoized so that components reading it only re-render when they move, not
  // whenever this wrapper re-renders.
  const item = useMemo(
    () => ({ index, count, angle: normalizeAngle(radians), sectorAngle }),
    [index, count, radians, sectorAngle]
  );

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
  // Layout animations can carry an angle outside the default sampling range.
  // Only the turn matters, so the range stays put while the angle moves
  // within it.
  const angleTurn = animationProps?.layoutAnimationConfig
    ? Math.floor(radians / (2 * Math.PI))
    : undefined;
  const position = useMemo(
    () =>
      typeof radiansValue === 'number' && typeof radiusValue === 'number'
        ? pointOnCircle({ radians: radiansValue, radius: radiusValue })
        : pointOnCircleAnimated({
            driver,
            radians: radiansValue,
            radius: radiusValue,
            angleRange:
              angleTurn === undefined
                ? undefined
                : animatedAngleRange(angleTurn * 2 * Math.PI),
          }),
    [driver, radiansValue, radiusValue, angleTurn]
  );

  // Moves the component from where the styles put it to the centre of the
  // circle.
  const anchorX = (layout.width - centerComponentLayout.width) / 2;
  const anchorY = (layout.height - centerComponentLayout.height) / 2;
  const isTurned = rotation !== undefined;

  // Same leak concern as `position` above: memoized on the actual inputs,
  // not recomputed on every unrelated re-render. A turned component keeps the
  // anchor as its own step, before the turn.
  const translateX = useMemo(
    () =>
      asAnimatedProp<number>(
        isTurned
          ? toNode(driver, position.x)
          : driver.subtract(position.x, -anchorX)
      ),
    [driver, isTurned, position.x, anchorX]
  );
  const translateY = useMemo(
    () =>
      asAnimatedProp<number>(
        isTurned
          ? toNode(driver, position.y)
          : driver.subtract(position.y, -anchorY)
      ),
    [driver, isTurned, position.y, anchorY]
  );
  const anchor = useMemo(
    () => ({
      x: asAnimatedProp<number>(toNode(driver, anchorX)),
      y: asAnimatedProp<number>(toNode(driver, anchorY)),
    }),
    [driver, anchorX, anchorY]
  );
  const transform = rotation
    ? getItemTransform({
        anchor,
        position: { x: translateX, y: translateY },
        nodes: {
          turn: asAnimatedProp<string>(rotation.turn),
          counterTurn: asAnimatedProp<string>(rotation.counterTurn),
        },
        rotateItems: rotation.rotateItems,
      })
    : [{ translateX }, { translateY }];

  return (
    <AnimatedView
      style={[
        circleComponentStyles.componentContainer,
        {
          opacity: asAnimatedProp<number>(opacity),
          transform,
        },
      ]}
      {...hiddenElementProps(isVisible)}
      onLayout={(event) => {
        const measured = event.nativeEvent.layout;
        setLayout((previous) => keepLayoutIfSame(previous, measured));
        onLayout?.(id ?? index, measured);
      }}
    >
      <CircleLayoutItemContext value={item}>
        {component}
      </CircleLayoutItemContext>
    </AnimatedView>
  );
  /* eslint-enable @eslint-react/static-components -- end of the driver-dependent animated component region (see disable comment above AnimatedView). */
});
