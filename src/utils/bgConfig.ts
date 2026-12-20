import type { BgConfig, ResolvedBgConfig } from '../types';

/**
 * Resolves a per-sector style value from a scalar, array, or function.
 * @param value The value to resolve — a single value, per-index array, or index function
 * @param index The sector index to resolve for
 * @returns The resolved scalar value for the given index
 */
export function resolveValue<T>(
  value: T | T[] | ((index: number) => T) | undefined,
  index: number
): T | undefined {
  if (typeof value === 'function') {
    return (value as (index: number) => T)(index);
  }
  if (Array.isArray(value)) {
    return value[index];
  }
  return value;
}

/**
 * Resolves a BgConfig with possible per-sector overrides into scalar values for one sector.
 * @param bgConfig The raw BgConfig which may contain arrays or functions
 * @param index The sector index to resolve for
 * @returns A ResolvedBgConfig with scalar values only
 */
export function resolveBgConfig(
  bgConfig: BgConfig,
  index: number
): ResolvedBgConfig {
  return {
    color: resolveValue(bgConfig.color, index),
    strokeColor: resolveValue(bgConfig.strokeColor, index),
    strokeWidth: resolveValue(bgConfig.strokeWidth, index),
    innerRadius: resolveValue(bgConfig.innerRadius, index),
    outerRadius: resolveValue(bgConfig.outerRadius, index),
    selectedIndex: bgConfig.selectedIndex,
    expandedOuterRadius: bgConfig.expandedOuterRadius,
    onSectorPress: bgConfig.onSectorPress,
    onSectorLongPress: bgConfig.onSectorLongPress,
    accessibilityLabel: resolveValue(bgConfig.accessibilityLabel, index),
    disabled: resolveValue(bgConfig.disabled, index),
  };
}
