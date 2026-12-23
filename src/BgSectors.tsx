import React, { use, useMemo } from 'react';

import { Bg } from './Bg';
import { CircleLayoutContext } from './CircleLayoutContext';
import { usePresence } from './hooks/usePresence';
import type { SvgComponents } from './svg';
import type { BgConfig, Layout } from './types';
import { VisibilityContext } from './VisibilityContext';
import { resolveBgConfig } from './utils/bgConfig';
import { animatesSectorExit, getItemIds } from './utils/presence';

/**
 * The background sectors, one per component. A sector follows its component's
 * id, and a removed one stays while it animates out.
 * @param props The properties passed to the component
 * @param props.svg The `react-native-svg` components to draw with.
 * @param props.components The components of the layout.
 * @param props.bgConfig The configuration for the background.
 * @param props.radius The radius of the circle.
 * @param props.largestComponentLayout The largest layout of any component.
 * @param props.centerComponentLayout The layout of the center component.
 * @returns The sectors.
 */
export function BgSectors({
  svg,
  components,
  bgConfig,
  radius,
  largestComponentLayout,
  centerComponentLayout,
}: {
  svg: SvgComponents;
  components: React.ReactNode[];
  bgConfig: BgConfig;
  radius: number;
  largestComponentLayout: Layout;
  centerComponentLayout: Layout;
}) {
  const { componentAngles, sectorAngles, totalParts, animationProps } =
    use(CircleLayoutContext);
  const visible = use(VisibilityContext);

  // A removed sector keeps the angles and settings it had.
  const placement = useMemo(
    () => ({ componentAngles, sectorAngles, totalParts }),
    [componentAngles, sectorAngles, totalParts]
  );
  const items = useMemo(
    () =>
      getItemIds(components).map((id, index) => ({
        id,
        value: { index, placement, ...resolveBgConfig(bgConfig, index) },
      })),
    [components, bgConfig, placement]
  );
  const { entries, remove } = usePresence(
    items,
    visible && animatesSectorExit(animationProps)
  );

  return entries.map(({ id, value, exiting, turn }) => (
    <Bg
      key={id}
      {...value}
      id={id}
      exiting={exiting}
      turn={turn}
      onExited={remove}
      svg={svg}
      largestComponentLayout={largestComponentLayout}
      centerComponentLayout={centerComponentLayout}
      radius={radius}
    />
  ));
}
