import type {
  CircleLayoutContextType,
  Layout,
  ResolvedBgConfig,
} from './types';
import type { SvgComponents } from './svg';
import { memo, use, useEffect, useId, useMemo, useRef, useState } from 'react';
import { asAnimatedProp } from './animation/animatedProp';
import { useAnimatedSectorPath, useVisibilityAnimation } from './hooks';
import { useAnimation } from './hooks/useAnimation';
import { useHeldMax } from './hooks/useHeldMax';
import { AnimationType } from './types';
import { CircleLayoutContext } from './CircleLayoutContext';
import { SectorGradientDefs } from './SectorGradientDefs';
import { resolveBgGeometry } from './utils/circle';
import { getGradientShape, isSameGradient } from './utils/gradient';
import { hiddenElementProps } from './utils/layout';
import { toNode } from './utils/rotation';
import { getSectorBounds, getSectorTrim } from './utils/sectorShape';

// One background sector.
// eslint-disable-next-line jsdoc/require-jsdoc -- the props are documented where they are typed.
function BgSector({
  index,
  radius,
  largestComponentLayout,
  centerComponentLayout,
  color = '#3d19e0',
  gradient,
  strokeColor,
  strokeWidth = 1,
  outerRadius,
  innerRadius = 0,
  gapAngle = 0,
  cornerRadius = 0,
  selectedIndex,
  expandedOuterRadius,
  onSectorPress,
  id,
  exiting,
  turn,
  onExited,
  placement,
  svg,
}: {
  id?: string;
  exiting?: boolean;
  turn?: number | undefined;
  onExited?: (id: string) => void;
  /** Where the sector sits, if not where the layout now puts it. */
  placement?: Pick<
    CircleLayoutContextType,
    'componentAngles' | 'sectorAngles' | 'totalParts'
  >;
  svg: SvgComponents;
  index: number;
  radius: number;
  largestComponentLayout: Layout;
  centerComponentLayout: Layout;
} & ResolvedBgConfig) {
  const { Svg, Path } = svg;
  // Ids are shared by the whole page on web, and React's own id has
  // characters that `url(#...)` can't carry.
  const gradientId = `circle-layout-gradient-${useId().replace(/[^\w-]/g, '')}`;
  const context = use(CircleLayoutContext);
  const {
    animationDriver: driver,
    animationProps,
    reduceMotion = false,
    rotation,
  } = context;
  const { sectorAngles, componentAngles, totalParts } = placement ?? context;
  const layoutAnimationConfig = animationProps?.layoutAnimationConfig;

  /* eslint-disable @eslint-react/static-components, react-hooks/static-components -- AnimatedSvg/AnimatedPath are memoized on `driver` (a dynamic, pluggable prop), not module-level constants, so they're necessarily defined inside the component; their identity stays stable across renders as long as `driver` doesn't change. */
  const AnimatedSvg = useMemo(
    () => driver.createAnimatedComponent(Svg),
    [driver, Svg]
  );
  const AnimatedPath = useMemo(
    () => driver.createAnimatedComponent(Path),
    [driver, Path]
  );

  const isSelected = selectedIndex === index;
  const canExpand = expandedOuterRadius !== undefined;
  const baseOuterRadius = outerRadius ?? radius;
  const targetOuterRadius =
    isSelected && canExpand ? expandedOuterRadius : baseOuterRadius;
  // The sector's peak possible radius: constant across select/deselect
  // (unlike targetOuterRadius, which flips between the base and expanded
  // radius). Used to size the SVG canvas so it never has to resize as
  // selection changes — see the useMemo below. Takes the max of the two
  // configured radii rather than assuming expandedOuterRadius is always
  // the larger one: a smaller expandedOuterRadius is allowed (CircleLayout
  // only warns about it in development), and sizing off it alone would clip
  // the (larger) resting sector even while unselected.
  const maxOuterRadius = canExpand
    ? Math.max(baseOuterRadius, expandedOuterRadius)
    : baseOuterRadius;
  // A sector shrinking over a layout animation keeps its canvas until it is
  // done.
  const canvasRadius = useHeldMax({
    value: maxOuterRadius,
    driver,
    config: layoutAnimationConfig,
  });

  const { startAngleInRadians, endAngleInRadians, size, center } = useMemo(
    () =>
      resolveBgGeometry({
        index,
        componentAngles,
        sectorAngles,
        totalParts,
        radius,
        // Sized to the sector's peak radius, not the current selection
        // target: targetOuterRadius changes the instant selection changes,
        // while the painted radius (expandRadiusValue) only catches up to
        // it gradually via animation. Sizing the canvas to the immediate
        // target made it snap on every select/deselect — shrinking out
        // from under the still-large painted sector on deselect and
        // clipping it mid-animation. Sizing to the constant peak instead
        // keeps the canvas stable throughout the whole animation.
        outerRadius: canvasRadius,
        largestComponentLayout,
        centerComponentLayout,
        strokeWidth,
      }),
    [
      index,
      componentAngles,
      sectorAngles,
      totalParts,
      radius,
      canvasRadius,
      largestComponentLayout,
      centerComponentLayout,
      strokeWidth,
    ]
  );

  const trim = getSectorTrim(
    gapAngle,
    getSectorBounds({ index, componentAngles, sectorAngles, totalParts })
  );

  const { isVisible, opacityValue, radiansValue, radiusValue } =
    useVisibilityAnimation(
      {
        index,
        radians: endAngleInRadians,
        startAngle: startAngleInRadians,
        radius: targetOuterRadius,
        useNativeDriver: false,
      },
      { id, exiting, turn, onExited }
    );

  // A dedicated animated value that smoothly retargets the outer radius on
  // selection change. `radiusValue` (from useCombinedAnimation) only snaps
  // to prop changes outside of its own entry/exit animation lifecycle, so
  // selection-driven expansion needs its own animation, kept separate from
  // (and only used instead of) the entry/exit radius animation. Used
  // whenever `canExpand` (an `expandedOuterRadius` is configured) — for
  // every sector in that bgConfig, not just whichever one ends up selected.
  // As a consequence, every such sector starts directly at its resting
  // outer radius rather than growing/sweeping in via a configured
  // LINEAR/CIRCULAR entry animation — see the effect below.
  const [expandRadiusValue] = useState(() =>
    driver.createValue(targetOuterRadius)
  );
  const previousTargetOuterRadiusRef = useRef<number | undefined>(undefined);
  const previousSelectedRef = useRef(isSelected);

  // The start angle only moves when the layout changes, so it has no entry or
  // exit of its own.
  const { value: startAngleValue } = useAnimation({
    driver,
    initialValue: startAngleInRadians,
    finalValue: startAngleInRadians,
    entryAnimationConfig: {},
    useNativeDriver: false,
    transitionConfig: layoutAnimationConfig,
  });
  // An entry that a sector starts from rest has nothing to grow or sweep.
  const growsIn =
    !canExpand &&
    animationProps?.animationConfigs[AnimationType.LINEAR] !== undefined;
  const sweepsIn =
    !canExpand &&
    animationProps?.animationConfigs[AnimationType.CIRCULAR] !== undefined;
  const isFollowed = layoutAnimationConfig !== undefined;

  const path = useAnimatedSectorPath({
    driver,
    radius: canExpand ? expandRadiusValue : radiusValue,
    startAngle: isFollowed ? startAngleValue : startAngleInRadians,
    endAngle: radiansValue,
    center,
    innerRadius,
    trim,
    cornerRadius,
    // The animated radius node (expandRadiusValue, or radiusValue during a
    // LINEAR entry animation) carries real pixel values, not a 0-1 progress,
    // so the interpolation domain must be seeded with the actual resting
    // radius — otherwise every sample lands near the bottom of a [0,1]
    // domain and gets linearly extrapolated once the real radius ticks in.
    // Uses the sector's constant peak radius (see maxOuterRadius above) so
    // the domain stays correct throughout a collapse too, while the node is
    // still transiently passing through values above the new, smaller
    // target.
    maxRadius: maxOuterRadius,
    // An expandable sector starts at rest (see the effect below), so its
    // path starts from the resting radius and end angle.
    initialRadius: isFollowed
      ? growsIn
        ? 0
        : targetOuterRadius
      : canExpand
        ? targetOuterRadius
        : undefined,
    initialStartAngle: startAngleInRadians,
    initialEndAngle: isFollowed
      ? sweepsIn
        ? startAngleInRadians
        : endAngleInRadians
      : canExpand
        ? endAngleInRadians
        : undefined,
  });

  // The first time this effect sees `canExpand`, it puts the end angle
  // straight at its resting value, skipping (only for this sector) any
  // CIRCULAR entry animation. The radius node already starts at its
  // resting value. The path starts from those same values (see
  // initialRadius and initialEndAngle above), so it no longer matters
  // whether this runs before or after the path's listeners are set up.
  // Later selection changes animate the radius to its new target, or jump
  // straight to it while reduce motion is on.
  useEffect(() => {
    if (!canExpand) return;
    if (previousTargetOuterRadiusRef.current === undefined) {
      if (driver.isAnimatedValue(radiansValue)) {
        driver.setValue(radiansValue, endAngleInRadians);
      }
    } else if (previousTargetOuterRadiusRef.current !== targetOuterRadius) {
      // Stop whatever is still moving the radius first, so a driver whose
      // `start` doesn't replace a running animation never has two timings
      // driving the same value when the selection changes quickly.
      driver.stopAnimation?.(expandRadiusValue);
      // A selection change uses the driver's defaults. A new radius is a
      // layout change, animated only when asked for.
      const config =
        previousSelectedRef.current !== isSelected ? {} : layoutAnimationConfig;
      if (reduceMotion || config === undefined) {
        driver.setValue(expandRadiusValue, targetOuterRadius);
      } else {
        driver.start(
          driver.timing(expandRadiusValue, targetOuterRadius, config, false)
        );
      }
    }
    previousTargetOuterRadiusRef.current = targetOuterRadius;
    previousSelectedRef.current = isSelected;
  }, [
    canExpand,
    targetOuterRadius,
    driver,
    expandRadiusValue,
    radiansValue,
    endAngleInRadians,
    reduceMotion,
    isSelected,
    layoutAnimationConfig,
  ]);

  // Don't leave the expand animation running on a sector that has gone.
  useEffect(
    () => () => driver.stopAnimation?.(expandRadiusValue),
    [driver, expandRadiusValue]
  );

  const fill = gradient ? `url(#${gradientId})` : color;
  const canvasX = (-size + centerComponentLayout.width) / 2;
  const canvasY = (-size + centerComponentLayout.height) / 2;
  // The canvas is centred on the circle, so turning it turns the sector
  // without redrawing its path.
  const canvasTransform = useMemo(
    () =>
      rotation
        ? [
            { translateX: asAnimatedProp<number>(toNode(driver, canvasX)) },
            { translateY: asAnimatedProp<number>(toNode(driver, canvasY)) },
            { rotate: asAnimatedProp<string>(rotation.turn) },
          ]
        : [{ translateX: canvasX }, { translateY: canvasY }],
    [driver, rotation, canvasX, canvasY]
  );

  return (
    <AnimatedSvg
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        transform: canvasTransform,
      }}
      width={size}
      height={size}
      // Every sector's canvas is sized/positioned identically (large enough
      // to fit the whole circle, not just this wedge), so they fully
      // overlap. Without this, the topmost (last-rendered) sector's canvas
      // would claim every touch within that shared bounding box regardless
      // of which wedge was actually tapped — RN's responder system hit-tests
      // a View's full layout rectangle, not the shape actually painted
      // inside it. `box-none` makes the canvas itself untouchable so a
      // touch falls through to whichever sector's `AnimatedPath` really
      // contains it.
      {...hiddenElementProps(isVisible, 'box-none')}
      testID={exiting ? undefined : `circle-layout-bg-svg-${index}`}
    >
      {gradient && (
        <SectorGradientDefs
          id={gradientId}
          svg={svg}
          shape={getGradientShape(gradient, {
            center,
            outerRadius: baseOuterRadius,
            innerRadius,
          })}
        />
      )}
      <AnimatedPath
        testID={exiting ? undefined : `circle-layout-bg-path-${index}`}
        d={asAnimatedProp(path)}
        fill={fill}
        stroke={strokeColor ?? fill}
        strokeOpacity={0.5}
        strokeWidth={strokeWidth}
        opacity={asAnimatedProp<number>(opacityValue)}
        onPress={
          isVisible && onSectorPress ? () => onSectorPress(index) : undefined
        }
      />
    </AnimatedSvg>
  );
  /* eslint-enable @eslint-react/static-components, react-hooks/static-components -- end of the driver-dependent animated component region (see disable comment above AnimatedSvg/AnimatedPath). */
}

/**
 * Whether a sector's props draw the same as before: a shallow comparison,
 * except that a gradient is compared by value.
 * @param previous The last props.
 * @param next The new props.
 * @returns Whether the sector can keep its last render.
 */
function isSameSector(
  previous: Parameters<typeof BgSector>[0],
  next: Parameters<typeof BgSector>[0]
): boolean {
  const keys = Object.keys(next) as (keyof typeof next)[];
  return (
    keys.length === Object.keys(previous).length &&
    keys.every((key) =>
      key === 'gradient'
        ? isSameGradient(previous.gradient, next.gradient)
        : Object.is(previous[key], next[key])
    )
  );
}

/**
 * One background sector, re-rendered only when its own resolved config, the
 * layout sizes or the selection change, not on every re-render of the parent.
 */
export const Bg = memo(BgSector, isSameSector);
