import { useEffect, useRef, useState } from 'react';

import type { AnimationDriver, DriverConfig } from '../animation/types';

/**
 * A size that grows at once and shrinks only after the layout animation that
 * shrinks it has had its time, so nothing is clipped on the way down.
 * @param input The size and how the layout animates.
 * @param input.value The size being animated to.
 * @param input.driver The driver used to time the wait.
 * @param input.config The layout animation's timing. Without it, the size is
 * passed through.
 * @returns The size to make room for.
 */
export function useHeldMax<D extends AnimationDriver>({
  value,
  driver,
  config,
}: {
  value: number;
  driver: D;
  config: DriverConfig<D> | undefined;
}): number {
  const [held, setHeld] = useState(value);
  const next = config === undefined ? value : Math.max(held, value);
  if (next !== held) setHeld(next);

  // A clock of its own, run with the same timing as the animation it waits for.
  const [clock] = useState(() => driver.createValue(0));
  const ticksRef = useRef(0);
  // Read through a ref, so that a new but equal config object doesn't restart
  // the wait on every render.
  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  });

  const isShrinking = next > value;
  useEffect(() => {
    if (!isShrinking) return;
    const tick = ++ticksRef.current;
    driver.start(driver.timing(clock, tick, configRef.current, false), () => {
      if (ticksRef.current === tick) setHeld(value);
    });
    return () => {
      // A later change replaces this wait.
      ticksRef.current += 1;
      driver.stopAnimation?.(clock);
    };
  }, [isShrinking, value, driver, clock]);

  return next;
}
