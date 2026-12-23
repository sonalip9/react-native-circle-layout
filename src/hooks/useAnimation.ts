import { useCallback, useEffect, useRef, useState } from 'react';

import type {
  AnimationDriver,
  DriverComposite,
  DriverConfig,
  DriverValue,
} from '../animation/types';

interface AnimationArgs<D extends AnimationDriver> {
  /**
   * The driver used to power the animation.
   */
  driver: D;
  /**
   * The start value of the animated value.
   */
  initialValue: number;
  /**
   * The end value of the animated value.
   */
  finalValue: number;
  /**
   * The configuration for the entry animation.
   */
  entryAnimationConfig: DriverConfig<D>;
  /**
   * The configuration for the exit animation.
   * Defaults to the entry animation config if not provided.
   */
  exitAnimationConfig?: DriverConfig<D>;
  /**
   * Whether to use the native animation driver.
   * @default true
   */
  useNativeDriver?: boolean;
  /**
   * The timing used to animate to a new resting number. Without it, the
   * value jumps.
   */
  transitionConfig?: DriverConfig<D> | undefined;
  /**
   * Which end the value belongs at: `false` for hidden, at `initialValue`.
   * Only read when the value has a `transitionConfig`.
   */
  isShown?: () => boolean;
  /**
   * Whether an entry or exit is moving the value right now. Whoever runs it
   * restarts it for new numbers, so a change is left to them.
   */
  isMoving?: () => boolean;
}

const EPSILON = 0.0001;

/**
 * A hook that creates entry and exit animations based on
 * the config.
 * @param props The configuration to create the animation.
 * @param props.driver The driver used to power the animation.
 * @param props.initialValue The start value of the animated value.
 * @param props.finalValue The end value of the animated value.
 * @param props.entryAnimationConfig The configuration for the entry animation.
 * @param props.exitAnimationConfig The configuration for the exit animation.
 * @param props.useNativeDriver Whether to use the native animation driver. Defaults to true.
 * @param props.transitionConfig The timing used to animate to a new resting number.
 * @param props.isShown Which end the value belongs at.
 * @param props.isMoving Whether an entry or exit is moving the value.
 * @returns The an object containing the animated value on which
 * the animation will be performed, the entry and exit animation function.
 */
export const useAnimation = <D extends AnimationDriver>({
  driver,
  initialValue,
  finalValue,
  entryAnimationConfig,
  exitAnimationConfig = entryAnimationConfig,
  useNativeDriver = true,
  transitionConfig,
  isShown,
  isMoving,
}: AnimationArgs<D>) => {
  const [value] = useState(
    () => driver.createValue(initialValue) as DriverValue<D>
  );

  const currentValueRef = useRef(initialValue);
  const previousInitialValueRef = useRef(initialValue);
  const previousFinalValueRef = useRef(finalValue);
  const isTransitionedRef = useRef(false);
  const hadTransitionRef = useRef(transitionConfig !== undefined);

  // Drivers that can't read a resting value on demand need a listener to
  // know where the value is. A listener costs an update on every frame
  // (with Animated's native driver, a native-to-JS event per frame), so it
  // is only added as a fallback.
  useEffect(() => {
    if (driver.getRestingValue) return;
    return driver.addValueListener(value, (currentValue) => {
      currentValueRef.current = currentValue;
    });
  }, [driver, value]);

  useEffect(() => {
    const previousInitialValue = previousInitialValueRef.current;
    const previousFinalValue = previousFinalValueRef.current;

    // `undefined` while an animation is moving the value: it is at neither
    // end, so nothing snaps.
    const currentValue = driver.getRestingValue
      ? driver.getRestingValue(value)
      : currentValueRef.current;

    const isAtPreviousInitial =
      currentValue !== undefined &&
      Math.abs(currentValue - previousInitialValue) < EPSILON;

    const isAtPreviousFinal =
      currentValue !== undefined &&
      Math.abs(currentValue - previousFinalValue) < EPSILON;

    const initialChanged = initialValue !== previousInitialValue;
    const finalChanged = finalValue !== previousFinalValue;

    previousInitialValueRef.current = initialValue;
    previousFinalValueRef.current = finalValue;

    const shown = isShown?.() ?? true;
    const restingValue = shown ? finalValue : initialValue;

    const hadTransition = hadTransitionRef.current;
    hadTransitionRef.current = transitionConfig !== undefined;

    if (transitionConfig !== undefined) {
      if (!hadTransition && !isMoving?.()) {
        // Nothing kept the value up to date while transitions were off.
        driver.setValue(value, restingValue);
        return;
      }
      const changed = shown ? finalChanged : initialChanged;
      if (!changed || isMoving?.()) return;
      if (shown) {
        isTransitionedRef.current = true;
        driver.start(
          driver.timing(value, finalValue, transitionConfig, useNativeDriver)
        );
      } else {
        driver.setValue(value, initialValue);
      }
    } else if (isTransitionedRef.current) {
      // Transitions were just turned off, so one may still be running.
      isTransitionedRef.current = false;
      driver.stopAnimation?.(value);
      driver.setValue(value, restingValue);
    } else if (isAtPreviousFinal && finalChanged) {
      driver.setValue(value, finalValue);
    } else if (isAtPreviousInitial && initialChanged) {
      driver.setValue(value, initialValue);
    }
  }, [
    driver,
    initialValue,
    finalValue,
    value,
    transitionConfig,
    useNativeDriver,
    isShown,
    isMoving,
  ]);

  // Don't leave a transition running on an element that has gone.
  useEffect(
    () => () => {
      if (isTransitionedRef.current) driver.stopAnimation?.(value);
    },
    [driver, value]
  );

  /**
   * Function to create a fade-in entry animation.
   */
  const entryAnimation = useCallback(
    () =>
      driver.timing(
        value,
        finalValue,
        entryAnimationConfig,
        useNativeDriver
      ) as DriverComposite<D>,
    [driver, entryAnimationConfig, finalValue, useNativeDriver, value]
  );

  /**
   * Function to create a fade-out exit animation.
   */
  const exitAnimation = useCallback(
    () =>
      driver.timing(
        value,
        initialValue,
        exitAnimationConfig,
        useNativeDriver
      ) as DriverComposite<D>,
    [driver, exitAnimationConfig, initialValue, useNativeDriver, value]
  );

  return { value, entryAnimation, exitAnimation };
};
