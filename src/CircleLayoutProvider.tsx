import React, { useMemo, useState } from 'react';

import type { AnimationDriver } from './animation/types';
import { rnAnimatedDriver } from './animation/rnAnimatedDriver';
import { CircleLayoutContext } from './CircleLayoutContext';
import type { CircleLayoutContextType, CircleLayoutProps } from './types';
import { useReduceMotion } from './hooks/useReduceMotion';
import { computeComponentAngles, nearestEquivalentAngle } from './utils/circle';
import { useRotationNodes } from './hooks/useRotationNodes';

type CircleLayoutProviderProps = Required<
  Omit<
    CircleLayoutProps<AnimationDriver>,
    | 'centerComponent'
    | 'containerStyle'
    | 'centerComponentContainerStyle'
    | 'components'
    | 'animationProps'
    | 'bgConfig'
    | 'animationDriver'
    | 'weights'
    | 'visible'
    | 'reduceMotion'
    | 'onShowEnd'
    | 'onHideEnd'
    | 'rotation'
    | 'rotateItems'
  > & {
    componentLength: number;
  }
> &
  Pick<
    CircleLayoutProps<AnimationDriver>,
    | 'animationProps'
    | 'animationDriver'
    | 'weights'
    | 'reduceMotion'
    | 'rotation'
    | 'rotateItems'
  >;
/**
 * A component that places a list of components in a circular layout.
 * @param props The properties passed to the component
 * @param props.radius The radius of the circle on which the components will be placed.
 * @param props.sweepAngle The distance in radians to be covered from the starting point. The value needs to be in radians.
 * @param props.startAngle The angle at which the first component will be placed. The value needs to be in radians.
 * @param props.componentLength The number of components to be placed in the circle layout.
 * @param props.children The child components to be rendered inside the circle layout.
 * @param props.animationProps The props for the animation.
 * @param props.animationDriver The animation driver used to power animations. Defaults to {@link rnAnimatedDriver}.
 * @param props.rotation How far to turn the layout, a number or an animated node.
 * @param props.rotateItems Whether components turn with the layout.
 * @param props.weights Optional weights for data-proportional angular placement.
 * @param props.reduceMotion When to skip animations for reduce motion. Defaults to `'system'`.
 * @see AnimationProps
 * @returns A component that places the passed components in a circular view.
 */
export const CircleLayoutProvider = ({
  sweepAngle,
  radius,
  startAngle,
  componentLength,
  children,
  animationProps,
  animationDriver = rnAnimatedDriver,
  weights,
  reduceMotion: reduceMotionMode,
  rotation,
  rotateItems = false,
}: React.PropsWithChildren<CircleLayoutProviderProps>) => {
  const reduceMotion = useReduceMotion(reduceMotionMode);

  // `startAngle` arrives wrapped to one turn. With layout animations on, it
  // is moved by whole turns to stay next to the last one, so a change that
  // crosses 0 takes the short way round. Every angle follows it.
  const [continued, setContinued] = useState({
    from: startAngle,
    to: startAngle,
  });
  let continuedStartAngle = continued.to;
  if (continued.from !== startAngle) {
    continuedStartAngle = animationProps?.layoutAnimationConfig
      ? nearestEquivalentAngle(startAngle, continued.to)
      : startAngle;
    setContinued({ from: startAngle, to: continuedStartAngle });
  }

  const { totalParts, sectorAngles, componentAngles } = useMemo(
    () =>
      computeComponentAngles({
        count: componentLength,
        sweepAngle,
        startAngle: continuedStartAngle,
        weights,
      }),
    [componentLength, sweepAngle, continuedStartAngle, weights]
  );

  const rotationNodes = useRotationNodes(animationDriver, rotation);
  const turned = useMemo(
    () => rotationNodes && { ...rotationNodes, rotateItems },
    [rotationNodes, rotateItems]
  );

  /**
   * The value passed to the context of the circle layout.
   */
  const contextValue: CircleLayoutContextType<AnimationDriver> = useMemo(
    () => ({
      totalParts,
      radius,
      startAngle: continuedStartAngle,
      // Without animationProps every entry and exit is instant, which is
      // what reduce motion asks for, whatever the driver.
      animationProps: reduceMotion ? undefined : animationProps,
      animationDriver,
      sectorAngles,
      componentAngles,
      reduceMotion,
      rotation: turned,
    }),
    [
      animationDriver,
      animationProps,
      reduceMotion,
      radius,
      continuedStartAngle,
      totalParts,
      sectorAngles,
      componentAngles,
      turned,
    ]
  );

  return (
    <CircleLayoutContext value={contextValue}>{children}</CircleLayoutContext>
  );
};
