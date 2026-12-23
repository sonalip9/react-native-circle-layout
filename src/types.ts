import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type {
  AnimatedNode,
  AnimationDriver,
  DriverConfig,
} from './animation/types';
import type { rnAnimatedDriver } from './animation/rnAnimatedDriver';
import type { RotationNodes } from './utils/rotation';

export enum AnimationType {
  /**
   * The configuration for the fade-in entry and fade-out exit
   * of the components. If this prop is undefined, then there
   * will be no animation.
   */
  OPACITY = 'opacityAnimationConfig',
  /**
   * The configuration for the linear entry and exit animations
   * of the components. The components will start from the
   * center and move to their final positions. If this
   * prop is undefined, then there will be no animation.
   */
  LINEAR = 'linearAnimationConfig',
  /**
   * The configuration for the circle entry and exit animations
   * of the components. The components will start from the
   * position of the first component and move along the
   * circumference of the circle to their final positions. If this
   * prop is undefined, then there will be no animation.
   */
  CIRCULAR = 'circularAnimationConfig',
}

export enum AnimationCombinationType {
  /**
   * The components will be animated at the same time.
   */
  PARALLEL = 'parallel',
  /**
   * The components will be animated one after the other.
   */
  SEQUENCE = 'sequence',
}

/**
 * The configuration for the animation. The shape of this type is determined
 * by the {@link AnimationDriver} in use — by default (the React Native
 * `Animated`-backed driver) it mirrors `Animated.TimingAnimationConfig`.
 * @default undefined
 * @see AnimationDriver
 * @see https://reactnative.dev/docs/animated#timing
 */
export type AnimationConfig<
  D extends AnimationDriver = typeof rnAnimatedDriver,
> = DriverConfig<D>;

export type AnimationProps<
  D extends AnimationDriver = typeof rnAnimatedDriver,
> = {
  /**
   * The configuration for the animation. The key of the record is the type of
   * animation and the value is the configuration for that animation. If a particular
   * animation type is not provided, then that animation will not be performed.
   *
   * The order of the animation is determined by the key order of the object.
   * @see AnimationType
   * @see AnimationConfig
   * @example
   * {
   *  [AnimationType.OPACITY]: {
   *    duration: 500,
   *    easing: Easing.inOut(Easing.ease),
   *  },
   *  [AnimationType.LINEAR]: {
   *    duration: 500,
   *  },
   * }
   */
  animationConfigs: Partial<Record<AnimationType, AnimationConfig<D>>>;
  /**
   * The type of composition animation to be performed with
   * all the animation configs provided.
   *
   * For those composition which perform animation in a particular order,
   * the order is picked by the key order of the animationConfigs object.
   * @see AnimationCombinationType
   */
  animationCombinationType: AnimationCombinationType;
  /**
   * The gap between the start of animation of 2 consecutive components.
   * This value is in milliseconds.
   * @default 0
   */
  animationGap?: number;
  /**
   * Animates items and background sectors from their old positions when
   * `radius`, `startAngle`, `sweepAngle` or `weights` change. All of them
   * move together, without `animationGap`. An empty object uses the driver's
   * defaults. Without this, they jump to the new positions.
   * @default undefined
   */
  layoutAnimationConfig?: AnimationConfig<D>;
};

/**
 * One colour of a gradient.
 */
export type GradientStop = {
  /** Where the colour sits, from 0 to 1. */
  offset: number;
  /** The colour at that point. */
  color: string;
  /**
   * How opaque the colour is, from 0 to 1.
   * @default 1
   */
  opacity?: number;
};

/**
 * A gradient fill for a background sector.
 * - `'linear'` runs across the whole circle, from the side at `angle` to the
 *   opposite one.
 * - `'radial'` runs outwards, from the inner radius to the outer radius.
 */
export type SectorGradient = {
  /** At least two, with their offsets in ascending order. */
  stops: GradientStop[];
} & (
  | {
      type: 'linear';
      /**
       * The side of the circle the first stop is on, in radians, measured
       * like `startAngle`: 0 is the left and angles increase clockwise.
       * @default 0
       */
      angle?: number;
    }
  | { type: 'radial' }
);

export type BgConfig = {
  /**
   * The fill color for the background of the circle layout.
   * A single value applies to all sectors. An array or function
   * provides per-sector styling (length must match components).
   * @default #3d19e0
   */
  color?: string | string[] | ((index: number) => string);
  /**
   * Fills the sectors with a gradient in place of `color`, and outlines them
   * with it unless `strokeColor` is set. It is placed on the circle at each
   * sector's resting `outerRadius`, so sectors of one size share one wash, and
   * an expanded sector carries on in the last colour. A single value applies
   * to all sectors. An array or function provides per-sector gradients
   * (length must match components).
   * @default undefined
   */
  gradient?:
    SectorGradient | SectorGradient[] | ((index: number) => SectorGradient);
  /**
   * The stroke color for the divider lines in the background.
   * A single value applies to all sectors. An array or function
   * provides per-sector styling (length must match components).
   * @default color
   */
  strokeColor?: string | string[] | ((index: number) => string);
  /**
   * The width of the stroke for the divider lines in the background.
   * A single value applies to all sectors. An array or function
   * provides per-sector styling (length must match components).
   * @default 1
   */
  strokeWidth?: number | number[] | ((index: number) => number);
  /**
   * The angle left empty between neighbouring sectors, in radians. Each gives
   * up half of it, and the two ends of a partial arc are not trimmed. A sector
   * no wider than what it gives up is not filled. The outline of each sector
   * covers `strokeWidth` of the gap in all.
   * @default 0
   */
  gapAngle?: number;
  /**
   * The radius of each sector's corners, in pixels. A donut slice rounds all
   * four; a pie slice rounds the outer two. Corners shrink to fit a thin ring
   * or a narrow sector. A single value applies to all sectors. An array or
   * function provides per-sector radii (length must match components).
   * @default 0
   */
  cornerRadius?: number | number[] | ((index: number) => number);
  /**
   * The radius of the inner circle in the background.
   * A single value applies to all sectors. An array or function provides
   * per-sector radii (length must match components).
   * If this prop is not provided, then there will be no inner circle in
   * the background and the background will be a filled circle with the
   * radius provided in the CircleLayoutProps.
   * If this prop is provided, then the background will have a donut shape
   * with the outer radius provided in the CircleLayoutProps and the
   * inner radius provided in this prop.
   * @default 0
   */
  innerRadius?: number | number[] | ((index: number) => number);
  /**
   * The radius of the outer circle in the background.
   * A single value applies to all sectors. An array or function provides
   * per-sector radii (length must match components).
   * If this prop is not provided, then the radius provided in the
   * CircleLayoutProps will be used as the outer radius of the background.
   * @default radius provided in CircleLayoutProps
   * @see CircleLayoutProps.radius
   * @see BgConfig.innerRadius
   */
  outerRadius?: number | number[] | ((index: number) => number);
  /**
   * The index of the sector that is currently selected. The selected
   * sector's outer radius animates to `expandedOuterRadius` (if provided)
   * instead of its normal resolved `outerRadius`.
   * @default undefined
   * @see BgConfig.expandedOuterRadius
   */
  selectedIndex?: number;
  /**
   * The outer radius the selected sector (`selectedIndex`) animates to.
   * No sector actually renders at this radius until it becomes
   * `selectedIndex`, but merely setting this prop (to any sector count)
   * opts every sector out of a configured LINEAR/CIRCULAR entry animation
   * for its radius/angle — they render immediately at their resting
   * position instead of growing/sweeping in — regardless of whether
   * `selectedIndex` is ever set. This is a tradeoff for reliably retargeting
   * the selected sector's radius later; see `Bg`'s seeding effect.
   *
   * It is meant to be larger than every sector's resting `outerRadius`
   * (`radius` by default). A smaller value makes the selected sector shrink
   * instead, and development builds log a warning naming those sectors.
   * @default undefined
   * @see BgConfig.selectedIndex
   */
  expandedOuterRadius?: number;
  /**
   * Called with a sector's index when its wedge is pressed.
   * @default undefined
   */
  onSectorPress?: (index: number) => void;
};

/**
 * The `BgConfig` keys that take a single value, an array with one value per
 * sector, or a function of the sector index.
 */
export const PER_SECTOR_BG_KEYS = [
  'color',
  'gradient',
  'strokeColor',
  'strokeWidth',
  'cornerRadius',
  'innerRadius',
  'outerRadius',
] as const satisfies readonly (keyof BgConfig)[];

type PerSectorBgKey = (typeof PER_SECTOR_BG_KEYS)[number];

/**
 * The single value a per-sector setting resolves to for one sector.
 */
type SectorValue<T> = T extends readonly (infer V)[]
  ? V
  : T extends (index: number) => infer V
    ? V
    : T;

/**
 * A `BgConfig` resolved for one sector: each per-sector setting becomes a
 * single value, and every other setting stays as it is.
 */
export type ResolvedBgConfig = {
  [K in keyof BgConfig]: K extends PerSectorBgKey
    ? SectorValue<BgConfig[K]>
    : BgConfig[K];
};

/**
 * When the layout skips its animations for people who asked their device to
 * reduce motion.
 * - `'system'` follows the device's reduce-motion setting, and keeps
 *   following it if it changes while the layout is shown.
 * - `'always'` skips animations whatever the device says.
 * - `'never'` always plays animations.
 */
export type ReduceMotion = 'system' | 'always' | 'never';

export type CircleLayoutProps<
  D extends AnimationDriver = typeof rnAnimatedDriver,
> = {
  /**
   * The list of components that needs to be placed in the circle.
   *
   * Each one is followed by its element's `key`, or by its index without
   * one, so give each a key if the list can change. A component with a key
   * keeps its state when the list is reordered, and one that is added or
   * removed runs the entry or exit animation on its own.
   */
  components: React.ReactNode[];
  /**
   * The component to be placed at the center.
   * @default undefined
   */
  centerComponent?: React.ReactNode | undefined;
  /**
   * The radius of the circle on which the components will
   * be placed.
   */
  radius: number;
  /**
   * The distance in radians to be covered from the starting point. The
   * value needs to be in radians.
   * @default 2 * Math.PI
   */
  sweepAngle?: number;
  /**
   * The angle at which the first component will be placed. The
   * value needs to be in radians. Angle 0 is the leftmost point of the circle
   * (9 o'clock) and angles increase clockwise.
   * @default 0
   */
  startAngle?: number;
  /**
   * Turns the components and background sectors round the centre, in radians,
   * clockwise. A rotation of `r` puts them where `startAngle + r` would,
   * without placing them again, so it suits an angle that changes often, such
   * as a wheel that follows a gesture. Components stay upright unless
   * `rotateItems` is set. Gestures are left to the app.
   *
   * Pass a number, or an animated node of the `animationDriver`. With the
   * default driver, set an animated value with `setValue` or animate it with
   * `useNativeDriver: true`: once a component has animated natively, React
   * Native rejects a JavaScript-driven animation on the same value.
   *
   * While this is set, the container is sized for the whole circle, whatever
   * the `sweepAngle`.
   * @default undefined
   * @see CircleLayoutProps.rotateItems
   */
  rotation?: AnimatedNode<D> | number | undefined;
  /**
   * Whether components turn with `rotation`, like the spokes of a wheel,
   * instead of staying upright.
   * @default false
   */
  rotateItems?: boolean;
  /**
   * The styling of the entire component's container.
   * @default undefined
   */
  containerStyle?: StyleProp<ViewStyle> | undefined;
  /**
   * The styling of the center component's container.
   * @default undefined
   */
  centerComponentContainerStyle?: StyleProp<ViewStyle> | undefined;
  /**
   * The props for the animation.
   * @default undefined
   * @see AnimationProps
   */
  animationProps?: AnimationProps<D>;
  /**
   * The background sectors drawn behind the components.
   * If this prop is not provided, then the background will not be shown.
   * Drawing it needs the optional peer dependency `react-native-svg`; without
   * it, one warning is logged and the components are placed without a
   * background.
   * @default undefined
   */
  bgConfig?: BgConfig | undefined;
  /**
   * The animation driver used to power entry/exit and background animations.
   * Defaults to a driver backed by React Native's core `Animated` API. Pass a
   * custom driver to power animations with a different animation library
   * (e.g. Reanimated, Moti).
   * @default rnAnimatedDriver
   * @see AnimationDriver
   */
  animationDriver?: D;
  /**
   * Optional weights for data-proportional angular placement. Each weight
   * controls the angular share of the corresponding component. When omitted,
   * all components receive equal spacing. Length must match `components`.
   * All values must be greater than 0.
   * @default undefined
   */
  weights?: number[];
  /**
   * Declarative visibility control for the circle layout components.
   * When `true`, components are shown (animated in); when `false`, they
   * are hidden (animated out). When `undefined`, visibility is controlled
   * imperatively via the ref's `showComponents`/`hideComponents` methods.
   *
   * When set to a boolean (not `undefined`), it takes over as the sole
   * source of truth for visibility: `CircleLayoutRef.showComponents` /
   * `hideComponents` become no-ops for the lifetime of the prop being
   * defined. See {@link CircleLayoutRef}.
   * @default undefined
   */
  visible?: boolean;
  /**
   * Called once the components are shown: after the last entry animation,
   * background sectors included, has finished. It works with both `visible`
   * and the ref, and also runs for a layout that mounts with `visible={true}`.
   *
   * Without `animationProps`, or while `reduceMotion` skips the animations,
   * it is called at once. A show that a hide interrupts never calls it.
   * @default undefined
   */
  onShowEnd?: (() => void) | undefined;
  /**
   * Called once the components are hidden: after the last exit animation,
   * background sectors included, has finished, so that you can for example
   * unmount a menu or remove its backdrop. It works with both `visible` and
   * the ref. It is not called for a layout that mounts hidden, since nothing
   * was shown.
   *
   * Without `animationProps`, or while `reduceMotion` skips the animations,
   * it is called at once. A hide that a show interrupts never calls it.
   * @default undefined
   */
  onHideEnd?: (() => void) | undefined;
  /**
   * Whether to skip animations for people who asked their device to reduce
   * motion. While animations are skipped, components appear and disappear
   * at once and a selected background sector jumps straight to its
   * `expandedOuterRadius`.
   * @default 'system'
   * @see ReduceMotion
   */
  reduceMotion?: ReduceMotion;
};

export type CircleLayoutRef = {
  /**
   * Function to show every component in the circle layout by
   * performing animation according to the passed config.
   *
   * No-op if the `visible` prop is set (not `undefined`) — in that mode
   * the prop is the sole source of truth for visibility instead of the ref.
   */
  showComponents: () => void;
  /**
   * Function to hide every component in the circle layout by
   * performing animation according to the passed config.
   *
   * No-op if the `visible` prop is set (not `undefined`) — in that mode
   * the prop is the sole source of truth for visibility instead of the ref.
   */
  hideComponents: () => void;
};

/**
 * Where a component sits in its circle layout. This is its resting place: the
 * values don't change frame by frame during an animation.
 * @see useCircleLayoutItem
 */
export type CircleLayoutItem = {
  /**
   * The component's position in `components`.
   */
  index: number;
  /**
   * The number of components in the layout.
   */
  count: number;
  /**
   * The angle of the component, in radians, in `[0, 2π)`. Angle 0 is the
   * leftmost point of the circle and angles increase clockwise.
   */
  angle: number;
  /**
   * The angle, in radians, from this component to the next one: its share of
   * the sweep. Negative when `sweepAngle` is negative. On a partial arc, the
   * last component's share lies beyond the end of the arc.
   */
  sectorAngle: number;
};

export type ComponentProps = {
  /**
   * The component to be displayed.
   */
  component: ReactNode;
  /**
   * The value of the component that is plotted.
   */
  index: number;
  /**
   * The angle at which this component will be placed on the circle.
   */
  radians: number;
  /**
   * The number of components in the layout.
   */
  count: number;
  /**
   * The angle, in radians, from this component to the next one.
   */
  sectorAngle: number;
  /**
   * Which item this is, across renders.
   */
  id?: string;
  /**
   * Whether the component has been removed and is animating out.
   */
  exiting?: boolean;
  /**
   * Its place among the components added or removed together.
   */
  turn?: number | undefined;
  /**
   * Called with the id once a removed component has finished animating out.
   */
  onExited?: (id: string) => void;
  /**
   * Called with the component's id, or its index without one, and its size
   * whenever its layout is measured. One callback serves every component, so
   * it can stay stable across renders.
   */
  onLayout?: (id: string | number, layout: Layout) => void;
  /**
   * The layout values of the component which can be used to calculate
   * the position of the component on the circle. This is calculated
   * when the layout of the component is calculated and is passed to
   * the parent CircleLayout component through the onLayout prop.
   */
  centerComponentLayout: Layout;
};

export type CircleLayoutContextType<
  D extends AnimationDriver = typeof rnAnimatedDriver,
> = {
  /**
   * The total number of parts the circle is divided into.
   */
  totalParts: number;
  /**
   * The radius of the circle on which the components will
   * be placed.
   */
  radius: number;
  /**
   * The angle at which the first component will be placed. The
   * value needs to be in radians.
   */
  startAngle: number;
  /**
   * The props for the animation.
   * @default undefined
   */
  animationProps?: AnimationProps<D> | undefined;
  /**
   * The animation driver used to power entry/exit and background animations.
   */
  animationDriver: D;
  /**
   * Whether animations are skipped right now because of `reduceMotion`.
   * While it is `true`, `animationProps` is left out as well.
   * @default false
   */
  reduceMotion?: boolean;
  /**
   * How the layout is turned, or `undefined` without a `rotation`.
   */
  rotation?: (RotationNodes<D> & { rotateItems: boolean }) | undefined;
  /**
   * The absolute angle (in radians) at which each component is placed.
   * Length equals the number of components. Angles increase from
   * `startAngle` and are not wrapped at 2π, so CIRCULAR animations always
   * move forward; they lie in `[0, 4π)`.
   */
  componentAngles: number[];
  /**
   * The angular span (in radians) from each component's placement angle to the
   * next component. For complete circles the last entry spans from the last
   * component back to the first; for partial arcs it covers the remaining arc.
   * Length equals the number of components.
   */
  sectorAngles: number[];
};

export type Layout = {
  width: number;
  height: number;
};
