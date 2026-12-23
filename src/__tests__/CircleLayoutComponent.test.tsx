import { Text } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';

import {
  expectPlacedAt,
  pointAt,
  readPlacement,
} from '../__fixtures__/placement';
import { rnAnimatedDriver } from '../animation/rnAnimatedDriver';
import { CircleLayoutComponent } from '../CircleLayoutComponent';
import { CircleLayoutContext } from '../CircleLayoutContext';
import { VisibilityContext } from '../VisibilityContext';
import {
  AnimationCombinationType,
  AnimationType,
  type CircleLayoutContextType,
  type Layout,
} from '../types';

const baseContext: CircleLayoutContextType = {
  totalParts: 3,
  radius: 100,
  startAngle: 0,
  sectorAngles: Array(3).fill((2 * Math.PI) / 3),
  componentAngles: [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3],
  animationDriver: rnAnimatedDriver,
};

const zeroCenterLayout: Layout = { width: 0, height: 0 };

const renderComponent = (
  overrides: Partial<{
    component: React.ReactNode;
    index: number;
    radians: number;
    centerComponentLayout: Layout;
    onLayout: (id: string | number, layout: Layout) => void;
    ctx: CircleLayoutContextType;
    visible: boolean;
  }> = {}
) => {
  const ctx = overrides.ctx ?? baseContext;
  return render(
    <CircleLayoutContext value={ctx}>
      <VisibilityContext value={overrides.visible ?? true}>
        <CircleLayoutComponent
          component={
            'component' in overrides ? overrides.component : <Text>Node</Text>
          }
          index={overrides.index ?? 0}
          radians={overrides.radians ?? 0}
          count={baseContext.totalParts}
          sectorAngle={baseContext.sectorAngles[0]!}
          centerComponentLayout={
            overrides.centerComponentLayout ?? zeroCenterLayout
          }
          onLayout={overrides.onLayout}
        />
      </VisibilityContext>
    </CircleLayoutContext>
  );
};

describe('CircleLayoutComponent', () => {
  describe('rendering', () => {
    it('renders the passed component', async () => {
      const { getByText } = await renderComponent({
        component: <Text>Hello</Text>,
      });
      expect(getByText('Hello')).toBeTruthy();
    });

    it.each([
      ['0', 0],
      ['π', Math.PI],
      ['3π/2', (3 * Math.PI) / 2],
      ['above 2π', 3 * Math.PI],
      ['below 0', -Math.PI / 4],
    ])('places the component at %s radians', async (_label, radians) => {
      const { getByText } = await renderComponent({ radians });

      expectPlacedAt(getByText('Node'), pointAt(100, radians));
    });

    it('places the component by its angle, not its index', async () => {
      const { getByText } = await renderComponent({
        index: 1000,
        radians: Math.PI / 2,
      });

      expectPlacedAt(getByText('Node'), pointAt(100, Math.PI / 2));
    });
  });

  describe('visibility (via VisibilityContext)', () => {
    it('renders the passed component when VisibilityContext is true', async () => {
      const { getByText } = await renderComponent({
        component: <Text>Hello</Text>,
        visible: true,
      });
      expect(getByText('Hello')).toBeTruthy();
    });

    it('still mounts the component when VisibilityContext is false (hidden via animation, not unmount)', async () => {
      const { getByText } = await renderComponent({
        component: <Text>Hello</Text>,
        visible: false,
      });
      expect(getByText('Hello', { includeHiddenElements: true })).toBeTruthy();
    });

    it('stops taking touches when VisibilityContext turns false after mount', async () => {
      const { rerender, getByText } = await render(
        <CircleLayoutContext value={baseContext}>
          <VisibilityContext value={true}>
            <CircleLayoutComponent
              component={<Text>Node</Text>}
              index={0}
              radians={0}
              count={3}
              sectorAngle={(2 * Math.PI) / 3}
              centerComponentLayout={zeroCenterLayout}
            />
          </VisibilityContext>
        </CircleLayoutContext>
      );
      expect(getByText('Node').parent!.props.pointerEvents).toBe('auto');

      await rerender(
        <CircleLayoutContext value={baseContext}>
          <VisibilityContext value={false}>
            <CircleLayoutComponent
              component={<Text>Node</Text>}
              index={0}
              radians={0}
              count={3}
              sectorAngle={(2 * Math.PI) / 3}
              centerComponentLayout={zeroCenterLayout}
            />
          </VisibilityContext>
        </CircleLayoutContext>
      );

      const host = getByText('Node', { includeHiddenElements: true }).parent!;
      expect(host.props.pointerEvents).toBe('none');
      expect(host.props.accessibilityElementsHidden).toBe(true);
    });
  });

  describe('onLayout callback', () => {
    it('reports its index and measured layout', async () => {
      const onLayout = jest.fn();
      const { getByText } = await renderComponent({ index: 2, onLayout });

      await act(() =>
        fireEvent(getByText('Node'), 'layout', {
          nativeEvent: { layout: { x: 0, y: 0, width: 24, height: 12 } },
        })
      );

      expect(onLayout).toHaveBeenCalledWith(
        2,
        expect.objectContaining({ width: 24, height: 12 })
      );
    });
  });

  describe('edge cases', () => {
    it('offsets the component by half the center component size', async () => {
      const { getByText } = await renderComponent({
        radians: 0,
        centerComponentLayout: { width: 80, height: 60 },
      });

      // The wrapper moves by (center size - component size) / 2 on top of
      // the point on the circle; the component's own size is still 0 here.
      expectPlacedAt(getByText('Node'), { x: -100 - 40, y: -30 });
    });

    it('renders a null component as an empty wrapper', async () => {
      const { toJSON } = await renderComponent({ component: null });

      expect(toJSON()).toMatchObject({ type: 'View', children: [] });
    });

    it('places the component at the center when the radius is 0', async () => {
      const { getByText } = await renderComponent({
        radians: Math.PI / 3,
        ctx: { ...baseContext, radius: 0 },
      });

      expectPlacedAt(getByText('Node'), { x: 0, y: 0 });
    });

    it('places the component on a very large circle', async () => {
      const { getByText } = await renderComponent({
        radians: Math.PI / 4,
        ctx: { ...baseContext, radius: 100000 },
      });

      expectPlacedAt(getByText('Node'), pointAt(100000, Math.PI / 4));
    });
  });

  describe('with animation context', () => {
    // CircleLayoutComponent now self-triggers showComponent()/hideComponent() on
    // mount (driven by VisibilityContext), which for these configs schedules a
    // real Animated.timing(..., { useNativeDriver: true }) run. Under a full
    // react-test-renderer tree that hits a pre-existing react/react-native
    // version mismatch in this environment (unrelated to this component's
    // logic — see Bg's identical mount-time pattern, which only avoids it by
    // passing useNativeDriver: false). Stub `driver.start` so these tests
    // exercise the real config-threading/render path without invoking that
    // native-driver internals.
    const nonNativeDriver = {
      ...rnAnimatedDriver,
      start: (
        _animation: ReturnType<typeof rnAnimatedDriver.sequence>,
        onComplete?: () => void
      ) => onComplete?.(),
    };

    it('positions component with OPACITY animation context', async () => {
      const ctx: CircleLayoutContextType = {
        ...baseContext,
        animationDriver: nonNativeDriver,
        animationProps: {
          animationConfigs: {
            [AnimationType.OPACITY]: { duration: 300 },
          },
          animationCombinationType: AnimationCombinationType.PARALLEL,
        },
      };
      const { getByText } = await renderComponent({ ctx });

      // The stubbed driver never moves values, so the component stays where
      // its OPACITY entry starts.
      expect(readPlacement(getByText('Node')).opacity).toBe(0);
    });

    it('positions component with LINEAR animation context', async () => {
      const ctx: CircleLayoutContextType = {
        ...baseContext,
        animationDriver: nonNativeDriver,
        animationProps: {
          animationConfigs: {
            [AnimationType.LINEAR]: { duration: 300 },
          },
          animationCombinationType: AnimationCombinationType.PARALLEL,
        },
      };
      const { getByText } = await renderComponent({ ctx, radians: Math.PI });

      // A LINEAR entry starts at the center.
      expectPlacedAt(getByText('Node'), { x: 0, y: 0 });
    });

    it('positions component with CIRCULAR animation context', async () => {
      const ctx: CircleLayoutContextType = {
        ...baseContext,
        animationDriver: nonNativeDriver,
        animationProps: {
          animationConfigs: {
            [AnimationType.CIRCULAR]: { duration: 300 },
          },
          animationCombinationType: AnimationCombinationType.PARALLEL,
        },
      };
      const { getByText } = await renderComponent({ ctx, radians: Math.PI });

      // A CIRCULAR entry starts at the context's start angle.
      expectPlacedAt(getByText('Node'), pointAt(100, 0));
    });

    it('positions component with all animation types and SEQUENCE combination', async () => {
      const ctx: CircleLayoutContextType = {
        ...baseContext,
        animationDriver: nonNativeDriver,
        animationProps: {
          animationConfigs: {
            [AnimationType.OPACITY]: { duration: 300 },
            [AnimationType.LINEAR]: { duration: 300 },
            [AnimationType.CIRCULAR]: { duration: 300 },
          },
          animationCombinationType: AnimationCombinationType.SEQUENCE,
          animationGap: 50,
        },
      };
      const { getByText } = await renderComponent({ ctx, radians: Math.PI });
      const placement = readPlacement(getByText('Node'));

      expect(placement.opacity).toBe(0);
      expect(placement.x).toBeCloseTo(0);
      expect(placement.y).toBeCloseTo(0);
    });
  });
});
