import type { AnimationDriver } from '../animation/types';
import {
  PER_SECTOR_BG_KEYS,
  type BgConfig,
  type CircleLayoutProps,
} from '../types';
import { resolveBgConfig } from './bgConfig';
import {
  computeComponentAngles,
  normalizeAngle,
  normalizeSweepAngle,
} from './circle';
import { validateGradient } from './gradient';
import { getSectorBounds, getSectorTrim } from './sectorShape';

/**
 * Checks the per-sector values of bgConfig: array lengths, and for every
 * sector the resolved stroke width and radii.
 * @param bgConfig The background configuration passed to CircleLayout
 * @param count The number of components
 * @param radius The radius of the circle, used as the default outer radius
 * @returns The error messages found
 */
function validateBgConfig(
  bgConfig: BgConfig,
  count: number,
  radius: number
): string[] {
  const errors: string[] = [];

  for (const key of PER_SECTOR_BG_KEYS) {
    const value = bgConfig[key];
    if (Array.isArray(value) && value.length !== count) {
      errors.push(
        `bgConfig.${key} array length (${value.length}) must match components length (${count})`
      );
    }
  }

  const { gapAngle, selectedIndex, expandedOuterRadius } = bgConfig;
  if (gapAngle !== undefined && !(Number.isFinite(gapAngle) && gapAngle >= 0)) {
    errors.push('bgConfig.gapAngle must be a finite number of at least 0');
  }
  if (
    selectedIndex !== undefined &&
    (!Number.isInteger(selectedIndex) ||
      selectedIndex < 0 ||
      selectedIndex >= count)
  ) {
    errors.push(
      `bgConfig.selectedIndex (${selectedIndex}) must be an integer within [0, ${count})`
    );
  }
  if (
    expandedOuterRadius !== undefined &&
    (!Number.isFinite(expandedOuterRadius) || expandedOuterRadius <= 0)
  ) {
    errors.push(
      'bgConfig.expandedOuterRadius must be a finite number greater than 0'
    );
  }

  for (let index = 0; index < count; index++) {
    const {
      gradient,
      strokeWidth = 0,
      cornerRadius = 0,
      innerRadius = 0,
      outerRadius = radius,
    } = resolveBgConfig(bgConfig, index);

    if (gradient !== undefined) {
      for (const problem of validateGradient(gradient)) {
        errors.push(`bgConfig.gradient at index ${index} ${problem}`);
      }
    }
    if (!Number.isFinite(strokeWidth) || strokeWidth < 0) {
      errors.push(
        `bgConfig.strokeWidth at index ${index} must be a finite number of at least 0`
      );
    }
    if (!Number.isFinite(cornerRadius) || cornerRadius < 0) {
      errors.push(
        `bgConfig.cornerRadius at index ${index} must be a finite number of at least 0`
      );
    }
    if (!Number.isFinite(innerRadius) || innerRadius < 0) {
      errors.push(
        `bgConfig.innerRadius at index ${index} must be a finite number of at least 0`
      );
    }
    if (!Number.isFinite(outerRadius) || outerRadius <= 0) {
      errors.push(
        `bgConfig.outerRadius at index ${index} must be a finite number greater than 0`
      );
    } else if (innerRadius >= outerRadius) {
      errors.push(
        `bgConfig.innerRadius (${innerRadius}) must be less than outerRadius (${outerRadius}) at index ${index}`
      );
    }
  }

  return errors;
}

/**
 * Checks that there is one weight per component and that every weight is
 * usable.
 * @param weights The weights to check
 * @param count The number of components
 * @returns The error messages found
 */
export function validateWeights(weights: number[], count: number): string[] {
  const errors: string[] = [];
  if (weights.length !== count) {
    errors.push(
      `Weights length (${weights.length}) must match components length (${count})`
    );
  }
  if (weights.some((w) => !Number.isFinite(w) || w <= 0)) {
    errors.push('All weights must be finite numbers greater than 0');
  }
  return errors;
}

/**
 * Throws one error listing every problem found, if there is any.
 * @param errors The error messages found
 * @throws {Error} If `errors` is not empty
 */
export function throwIfErrors(errors: string[]): void {
  if (errors.length > 0) {
    throw new Error(errors.join('\n'));
  }
}

/**
 * Validates the props passed to the CircleLayout component.
 * Throws one error listing every problem found.
 * @param props The properties passed to the component
 */
export function validateProps<D extends AnimationDriver>(
  props: CircleLayoutProps<D>
): void {
  const errors: string[] = [];
  const count = props.components.length;

  if (count < 2) {
    errors.push('At least two components need to be passed to CircleLayout');
  }
  if (!Number.isFinite(props.radius) || props.radius <= 0) {
    errors.push('Radius needs to be a finite number greater than 0');
  }

  if (props.sweepAngle !== undefined && !Number.isFinite(props.sweepAngle)) {
    errors.push('Sweep angle must be a finite number');
  } else if (props.sweepAngle === 0) {
    errors.push('Sweep angle cannot be 0');
  }
  if (props.startAngle !== undefined && !Number.isFinite(props.startAngle)) {
    errors.push('Start angle must be a finite number');
  }

  if (typeof props.rotation === 'number' && !Number.isFinite(props.rotation)) {
    errors.push('Rotation must be a finite number');
  }

  if (props.weights !== undefined) {
    errors.push(...validateWeights(props.weights, count));
  }

  if (props.bgConfig) {
    errors.push(...validateBgConfig(props.bgConfig, count, props.radius));
  }

  throwIfErrors(errors);
}

/**
 * Describes the sectors that selecting would shrink rather than grow,
 * because their resting outer radius is larger than
 * `bgConfig.expandedOuterRadius`.
 * @param props The properties passed to the component
 * @param props.bgConfig The background configuration, if any
 * @param props.components The components, one sector each
 * @param props.radius The circle's radius, the default outer radius
 * @returns The warning message, or undefined when no sector would shrink
 */
export function getExpandedRadiusWarning<D extends AnimationDriver>({
  bgConfig,
  components,
  radius,
}: CircleLayoutProps<D>): string | undefined {
  const expanded = bgConfig?.expandedOuterRadius;
  if (bgConfig === undefined || expanded === undefined) return undefined;

  const shrinking = components.flatMap((_, index) => {
    const { outerRadius = radius } = resolveBgConfig(bgConfig, index);
    return expanded < outerRadius ? [`${index} (${outerRadius})`] : [];
  });
  if (shrinking.length === 0) return undefined;

  const sectors = shrinking.length === 1 ? 'sector' : 'sectors';
  return `bgConfig.expandedOuterRadius (${expanded}) is smaller than the resting outer radius of ${sectors} ${shrinking.join(', ')}, so a selected sector shrinks instead of growing`;
}

/**
 * Describes the sectors `bgConfig.gapAngle` leaves nothing of, because they
 * are no wider than what the gap takes from them.
 * @param props The properties passed to the component
 * @returns The warning message, or undefined when every sector shows
 */
export function getSectorGapWarning<D extends AnimationDriver>(
  props: CircleLayoutProps<D>
): string | undefined {
  const gapAngle = props.bgConfig?.gapAngle;
  if (!gapAngle) return undefined;

  const count = props.components.length;
  const angles = computeComponentAngles({
    ...normalizeAngles(props),
    count,
    ...(props.weights && { weights: props.weights }),
  });
  const removed = props.components.flatMap((_, index) => {
    const bounds = getSectorBounds({ index, ...angles });
    const { start, end } = getSectorTrim(gapAngle, bounds);
    return Math.abs(bounds.endAngle - bounds.startAngle) <= start + end
      ? [index]
      : [];
  });
  if (removed.length === 0) return undefined;

  const sectors = removed.length === 1 ? 'sector' : 'sectors';
  return `bgConfig.gapAngle (${gapAngle}) leaves nothing of ${sectors} ${removed.join(', ')}`;
}

/**
 * Fills in the default angles and wraps them into their canonical ranges.
 * @param angles The angles as passed by the caller
 * @param angles.startAngle The starting angle, in radians
 * @param angles.sweepAngle The sweep angle, in radians
 * @returns The normalized startAngle and sweepAngle
 */
export function normalizeAngles({
  startAngle = 0,
  sweepAngle = 2 * Math.PI,
}: {
  startAngle?: number;
  sweepAngle?: number;
}): { startAngle: number; sweepAngle: number } {
  return {
    startAngle: normalizeAngle(startAngle),
    sweepAngle: normalizeSweepAngle(sweepAngle),
  };
}

/**
 * Fills in default angles and wraps them into their canonical ranges.
 * Expects props that already passed {@link validateProps}.
 * @param props The properties passed to the component
 * @returns The props with sweepAngle and startAngle normalized
 */
export function normalizeProps<D extends AnimationDriver>(
  props: CircleLayoutProps<D>
): CircleLayoutProps<D> & {
  sweepAngle: number;
  startAngle: number;
} {
  return {
    ...props,
    ...normalizeAngles(props),
  };
}
