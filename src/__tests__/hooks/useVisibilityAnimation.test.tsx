import { renderHook } from '@testing-library/react-native';

import { rnAnimatedDriver } from '../../animation/rnAnimatedDriver';
import { CircleLayoutContext } from '../../CircleLayoutContext';
import { useVisibilityAnimation } from '../../hooks/useVisibilityAnimation';
import type { CircleLayoutContextType } from '../../types';
import { VisibilityContext } from '../../VisibilityContext';

const context: CircleLayoutContextType = {
  totalParts: 2,
  radius: 100,
  startAngle: 0,
  sectorAngles: [Math.PI, Math.PI],
  componentAngles: [0, Math.PI],
  animationDriver: rnAnimatedDriver,
};

const makeWrapper =
  (visible: boolean) =>
  ({ children }: { children: React.ReactNode }) => (
    <CircleLayoutContext value={context}>
      <VisibilityContext value={visible}>{children}</VisibilityContext>
    </CircleLayoutContext>
  );

describe('useVisibilityAnimation', () => {
  it('shows the element when the layout is visible', async () => {
    const { result } = await renderHook(
      () => useVisibilityAnimation({ index: 0, radians: 0 }),
      { wrapper: makeWrapper(true) }
    );

    expect(result.current.isVisible).toBe(true);
    expect(result.current.opacityValue).toBe(1);
  });

  it('hides the element when the layout is hidden', async () => {
    const { result } = await renderHook(
      () => useVisibilityAnimation({ index: 0, radians: 0 }),
      { wrapper: makeWrapper(false) }
    );

    expect(result.current.isVisible).toBe(false);
    expect(result.current.opacityValue).toBe(0);
  });

  it('passes the position values through', async () => {
    const { result } = await renderHook(
      () => useVisibilityAnimation({ index: 1, radians: Math.PI }),
      { wrapper: makeWrapper(true) }
    );

    expect(result.current.radiansValue).toBe(Math.PI);
    expect(result.current.radiusValue).toBe(100);
  });
});
