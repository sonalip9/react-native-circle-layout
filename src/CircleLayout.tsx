import React, { useEffect } from 'react';

import type { AnimationDriver } from './animation/types';
import { CircleLayoutContent } from './CircleLayoutContent';
import { CircleLayoutProvider } from './CircleLayoutProvider';
import type { CircleLayoutProps, CircleLayoutRef } from './types';
import {
  getExpandedRadiusWarning,
  getSectorGapWarning,
  normalizeProps,
  validateProps,
} from './utils';
import { getDuplicateKeys } from './utils/presence';

/**
 * A component that places a list of components in a circular layout.
 * @param props The properties passed to the component
 * @param props.components The list of components to be placed in the circle layout.
 * @param props.radius The radius of the circle on which the components will be placed.
 * @param props.centerComponent The component to be placed at the center of the circle layout.
 * @param props.sweepAngle The distance in radians to be covered from the starting point. The value needs to be in radians.
 * @param props.startAngle The angle at which the first component will be placed. The value needs to be in radians.
 * @param props.rotation How far to turn the layout, a number or an animated node.
 * @param props.rotateItems Whether components turn with the layout.
 * @param props.containerStyle The styling of the entire component's container.
 * @param props.centerComponentContainerStyle The styling of the center component's container.
 * @param props.animationProps The props for the animation.
 * @param props.reduceMotion When to skip animations for people who asked their device to reduce motion.
 * @param props.onShowEnd Called once the entry has finished for every component.
 * @param props.onHideEnd Called once the exit has finished for every component.
 * @param props.ref The ref that is used to expose the show and hide function of the
 * component to parent components.
 * @see AnimationProps
 * @see CircleLayoutRef
 * @returns A component that places the passed components in a circular view.
 */
export const CircleLayout = <D extends AnimationDriver>({
  ref,
  ...circleLayoutProps
}: CircleLayoutProps<D> & { ref?: React.Ref<CircleLayoutRef> }) => {
  validateProps<D>(circleLayoutProps);
  // A string, so the effect only warns again when the message changes, not
  // on every render that passes a new but equal bgConfig object.
  const warning = __DEV__
    ? getExpandedRadiusWarning<D>(circleLayoutProps)
    : undefined;
  useEffect(() => {
    if (warning) console.warn(`react-native-circle-layout: ${warning}`);
  }, [warning]);
  const gapWarning = __DEV__
    ? getSectorGapWarning<D>(circleLayoutProps)
    : undefined;
  useEffect(() => {
    if (gapWarning) console.warn(`react-native-circle-layout: ${gapWarning}`);
  }, [gapWarning]);
  const duplicateKeys = __DEV__
    ? getDuplicateKeys(circleLayoutProps.components).join(', ')
    : '';
  useEffect(() => {
    if (duplicateKeys) {
      console.warn(
        `react-native-circle-layout: more than one of the components has the key ${duplicateKeys}. Give each one its own, so it can be followed when they change`
      );
    }
  }, [duplicateKeys]);
  const {
    components,
    radius,
    centerComponent,
    sweepAngle,
    startAngle,
    containerStyle,
    centerComponentContainerStyle,
    animationProps,
    animationDriver,
    bgConfig,
    weights,
    visible,
    reduceMotion,
    onShowEnd,
    onHideEnd,
    rotation,
    rotateItems,
  } = normalizeProps<D>(circleLayoutProps);

  return (
    <CircleLayoutProvider
      sweepAngle={sweepAngle}
      radius={radius}
      startAngle={startAngle}
      componentLength={components.length}
      animationProps={animationProps}
      animationDriver={animationDriver}
      weights={weights}
      reduceMotion={reduceMotion}
      rotation={rotation}
      rotateItems={rotateItems}
    >
      <CircleLayoutContent
        ref={ref}
        radius={radius}
        components={components}
        centerComponent={centerComponent}
        containerStyle={containerStyle}
        centerComponentContainerStyle={centerComponentContainerStyle}
        sweepAngle={sweepAngle}
        bgConfig={bgConfig}
        visible={visible}
        onShowEnd={onShowEnd}
        onHideEnd={onHideEnd}
      />
    </CircleLayoutProvider>
  );
};
