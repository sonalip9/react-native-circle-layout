import React, { useMemo } from 'react';

import { CircleLayoutContext } from '../CircleLayoutContext';
import { AnimationCombinationType, AnimationType } from '../types';

import { useAnimation } from './useAnimation';

type UseCombinedAnimation = {
  /**
   * The value of the component that is plotted.
   */
  index: number;
  /**
   * The angle at which this component will be placed on the circle.
   */
  radians: number;
  /**
   * The angle from which the component will start its circular animation.
   * Defaults to the starting angle of the context if not provided.
   */
  startAngle?: number;
  /**
   * The radius from which the component will end its linear animation.
   * The component will start its linear animation from the center of the
   * circle (radius 0) to this radius value.
   * Defaults to context radius value if not provided.
   */
  radius?: number;
  /**
   * Whether to use the native animation driver for timing animations.
   * @default true
   */
  useNativeDriver?: boolean;
};

/**
 * How an element added to or removed from the layout on its own moves.
 */
export type OwnMove = {
  /** Its place among the elements added or removed together. */
  turn: number;
  /** Whether it stays at its angle, without the CIRCULAR animation. */
  inPlace: boolean;
};

/**
 * A hook to perform entry and exit animation of each of the config
 * passed.
 * @param props The props passed to the hook.
 * @param props.index The value of the component that is plotted.
 * @param props.radians The angle at which this component will be placed on the circle.
 * @param props.startAngle The angle from which the component will start its circular animation.
 * Defaults to the starting angle of the context if not provided.
 * @param props.radius The radius from which the component will start its linear animation.
 * Defaults to context radius value if not provided.
 * @param props.useNativeDriver Whether to use the native animation driver. Defaults to true.
 * @returns An object containing animated value for the animation config passed,
 * the entry and exit functions and the visibility state of the component.
 */
export const useCombinedAnimation = ({
  index,
  radians,
  startAngle,
  radius,
  useNativeDriver = true,
}: UseCombinedAnimation) => {
  const {
    totalParts,
    animationProps,
    animationDriver: driver,
    radius: contextRadius,
    startAngle: contextStartAngle,
  } = React.use(CircleLayoutContext);

  const opacityAnimationConfig =
    animationProps?.animationConfigs[AnimationType.OPACITY];
  const linearAnimationConfig =
    animationProps?.animationConfigs[AnimationType.LINEAR];
  const circularAnimationConfig =
    animationProps?.animationConfigs[AnimationType.CIRCULAR];
  const layoutAnimationConfig = animationProps?.layoutAnimationConfig;

  // The visibility last asked for, and the `onEnd` of an entry or exit that
  // is still running.
  const shownRef = React.useRef(true);
  const movingRef = React.useRef<{
    onEnd: (() => void) | undefined;
    own: OwnMove | undefined;
  }>(null);
  const isShown = React.useCallback(() => shownRef.current, []);
  const isMoving = React.useCallback(() => movingRef.current !== null, []);
  // An in-place entry or exit leaves the angle alone, so a change to it can
  // still be animated.
  const isSweeping = React.useCallback(
    () => movingRef.current !== null && !movingRef.current.own?.inPlace,
    []
  );

  /**
   * A flag to determine the visibility state of the component.
   */
  const [componentVisible, setComponentVisible] = React.useState(true);

  /**
   * The animated value that is responsible for the opacity of the component.
   */
  const {
    value: opacityAnimated,
    entryAnimation: opacityEntryAnimation,
    exitAnimation: opacityExitAnimation,
  } = useAnimation({
    driver,
    initialValue: 0,
    finalValue: 1,
    entryAnimationConfig: opacityAnimationConfig ?? {},
    useNativeDriver,
  });
  // The value of opacity depending on the props of the component.
  const opacityValue = React.useMemo(
    () =>
      (opacityAnimationConfig && opacityAnimated) || (componentVisible ? 1 : 0),
    [componentVisible, opacityAnimationConfig, opacityAnimated]
  );

  /**
   * The animated value that is responsible for the radius of the component.
   * This results in the linear animation of the component from the center to its
   * final position.
   */
  const {
    value: animatedRadius,
    entryAnimation: linearEntryAnimation,
    exitAnimation: linearExitAnimation,
  } = useAnimation({
    driver,
    // Without a LINEAR entry, a transitioning radius has nowhere else to be.
    initialValue:
      layoutAnimationConfig && !linearAnimationConfig
        ? (radius ?? contextRadius)
        : 0,
    finalValue: radius ?? contextRadius,
    entryAnimationConfig: linearAnimationConfig ?? {},
    useNativeDriver,
    transitionConfig: layoutAnimationConfig,
    isShown,
    isMoving: linearAnimationConfig ? isMoving : undefined,
  });
  // The value of radius depending on the props of the component.
  const radiusValue = useMemo(
    () =>
      ((linearAnimationConfig || layoutAnimationConfig) && animatedRadius) ||
      radius ||
      contextRadius,
    [
      linearAnimationConfig,
      layoutAnimationConfig,
      radius,
      animatedRadius,
      contextRadius,
    ]
  );

  /**
   * The animated value that is responsible for the radians of the component.
   * This results in the circular animation of the component from the position of
   * the first component to its final position.
   */
  const {
    value: animatedRadians,
    entryAnimation: circularEntryAnimation,
    exitAnimation: circularExitAnimation,
  } = useAnimation({
    driver,
    initialValue:
      layoutAnimationConfig && !circularAnimationConfig
        ? radians
        : (startAngle ?? contextStartAngle),
    finalValue: radians,
    entryAnimationConfig: circularAnimationConfig ?? {},
    useNativeDriver,
    transitionConfig: layoutAnimationConfig,
    isShown,
    isMoving: circularAnimationConfig ? isSweeping : undefined,
  });
  // The value of radians depending on the props of the component. An angle of
  // 0 is falsy, so this can't fall back with `||`.
  const radiansValue = useMemo(
    () =>
      circularAnimationConfig || layoutAnimationConfig
        ? animatedRadians
        : radians,
    [circularAnimationConfig, layoutAnimationConfig, radians, animatedRadians]
  );

  type Composite = ReturnType<typeof driver.delay>;

  /**
   * Builds the composite that enters or exits the component with the current
   * numbers, or nothing when there are no animationProps.
   * @param entering Whether to build the entry or the exit.
   * @param staggered Whether to wait this component's turn, per `animationGap`.
   * @param own Set for an element added or removed on its own.
   * @returns The composite, or undefined.
   */
  const buildAnimation = (
    entering: boolean,
    staggered: boolean,
    own: OwnMove | undefined
  ) => {
    if (animationProps === undefined) return undefined;

    const animations: Composite[] = [];
    const types = Object.keys(
      animationProps.animationConfigs
    ) as AnimationType[];
    for (const type of types) {
      if (animationProps.animationConfigs[type] === undefined) continue;
      switch (type) {
        case AnimationType.OPACITY:
          animations.push(
            entering ? opacityEntryAnimation() : opacityExitAnimation()
          );
          break;
        case AnimationType.LINEAR:
          animations.push(
            entering ? linearEntryAnimation() : linearExitAnimation()
          );
          break;
        case AnimationType.CIRCULAR:
          if (own?.inPlace) {
            // Only as it starts: a restart must not cut a layout animation
            // short.
            if (entering && staggered) {
              driver.setValue(animatedRadians, radians);
            }
            break;
          }
          animations.push(
            entering ? circularEntryAnimation() : circularExitAnimation()
          );
          break;
        default:
          throw new Error('Unrecognized config type');
      }
    }
    // Exits run in the reverse order of entries.
    if (!entering) animations.reverse();

    const turn = own?.turn ?? (entering ? index : totalParts - index - 1);
    animations.unshift(
      driver.delay(staggered ? turn * (animationProps.animationGap ?? 0) : 0)
    );

    return animationProps.animationCombinationType ===
      AnimationCombinationType.SEQUENCE
      ? driver.sequence(animations)
      : driver.parallel(animations);
  };

  // Read when an animation starts, so that showing and hiding keep the same
  // identity when a number changes and nothing replays on its own.
  const buildAnimationRef = React.useRef(buildAnimation);
  React.useLayoutEffect(() => {
    buildAnimationRef.current = buildAnimation;
  });

  /**
   * Counts show/hide requests so a hide that a later show interrupted can't
   * mark the component hidden when its (stopped) animation calls back.
   */
  const visibilityRequestRef = React.useRef(0);

  const move = React.useCallback(
    (
      entering: boolean,
      onEnd: (() => void) | undefined,
      staggered: boolean,
      own: OwnMove | undefined
    ) => {
      const request = ++visibilityRequestRef.current;
      shownRef.current = entering;
      const finish = () => {
        if (visibilityRequestRef.current !== request) return;
        movingRef.current = null;
        if (!entering) setComponentVisible(false);
        onEnd?.();
      };

      const animation = buildAnimationRef.current(entering, staggered, own);
      if (animation === undefined) {
        finish();
        return;
      }
      movingRef.current = { onEnd, own };
      driver.start(animation, finish);
    },
    [driver]
  );

  const animates = animationProps !== undefined;

  /**
   * Function to hide the component by performing the animation configs passed.
   * `onEnd` is called once it is hidden, unless a later show or hide replaced
   * this one.
   */
  const hideComponent = React.useCallback(
    (onEnd?: () => void, own?: OwnMove) => move(false, onEnd, true, own),
    // A new identity when animations are switched on or off, so that a
    // running one is replaced.
    // eslint-disable-next-line react-hooks/exhaustive-deps, @eslint-react/exhaustive-deps -- a new identity when animations are switched on or off.
    [move, animates]
  );

  /**
   * Function to show the component by performing the animation configs passed.
   *
   * Without an OPACITY config, opacity comes from `componentVisible`, so it
   * is set before the entry starts: a LINEAR or CIRCULAR entry must be seen
   * moving in rather than appearing once it has finished.
   *
   * `onEnd` is called once the entry has finished, unless a later show or hide
   * replaced this one.
   */
  const showComponent = React.useCallback(
    (onEnd?: () => void, own?: OwnMove) => {
      setComponentVisible(true);
      move(true, onEnd, true, own);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps, @eslint-react/exhaustive-deps -- a new identity when animations are switched on or off.
    [move, animates]
  );

  // An entry or exit that is running was built for the old numbers, so it
  // starts again from where it is, without waiting its turn a second time.
  const targetRadius = radius ?? contextRadius;
  const fromAngle = startAngle ?? contextStartAngle;
  const builtForRef = React.useRef([targetRadius, radians, fromAngle]);
  React.useEffect(() => {
    const [builtRadius, builtRadians, builtFrom] = builtForRef.current;
    builtForRef.current = [targetRadius, radians, fromAngle];
    const changed =
      builtRadius !== targetRadius ||
      builtRadians !== radians ||
      builtFrom !== fromAngle;
    if (!changed || movingRef.current === null) return;
    const { onEnd, own } = movingRef.current;
    move(shownRef.current, onEnd, false, own);
  }, [move, targetRadius, radians, fromAngle]);

  return {
    opacityValue,
    radiansValue,
    radiusValue,
    hideComponent,
    showComponent,
  };
};
