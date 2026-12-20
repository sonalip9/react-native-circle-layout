import { AccessibilityInfo, Text } from 'react-native';
import { act, render } from '@testing-library/react-native';

import { readPlacement } from '../__fixtures__/placement';

import { rnAnimatedDriver } from '../animation/rnAnimatedDriver';
import { CircleLayout } from '../CircleLayout';
import { resetReduceMotionCache } from '../hooks/useReduceMotion';
import {
  AnimationCombinationType,
  AnimationType,
  type AnimationProps,
  type ReduceMotion,
} from '../types';

const animationProps: AnimationProps = {
  animationConfigs: { [AnimationType.OPACITY]: { duration: 500 } },
  animationCombinationType: AnimationCombinationType.PARALLEL,
};

const items = Array.from({ length: 3 }, (_, i) => (
  <Text key={i} testID={`item-${i}`}>
    Item {i}
  </Text>
));

/**
 * Renders a shown layout with a 500 ms fade, then hides it.
 * @param reduceMotion The layout's `reduceMotion` prop.
 * @returns Item 0's opacity just before and right after the hide, before
 * any animation time passes, and the spy on the driver's `start`.
 */
const hideWithFade = async (reduceMotion?: ReduceMotion) => {
  const start = jest.fn(rnAnimatedDriver.start);
  const driver = { ...rnAnimatedDriver, start };
  const layout = (visible: boolean) => (
    <CircleLayout
      components={items}
      radius={100}
      animationProps={animationProps}
      animationDriver={driver}
      reduceMotion={reduceMotion}
      visible={visible}
    />
  );
  const screen = await render(layout(true));
  // Let the async device-setting query answer and any entry fade finish.
  await act(async () => {});
  await act(() => {
    jest.runAllTimers();
  });
  start.mockClear();
  const item = () =>
    screen.getByTestId('item-0', { includeHiddenElements: true });
  const opacityBefore = readPlacement(item()).opacity;

  await act(async () => {
    await screen.rerender(layout(false));
  });

  return { opacityBefore, opacity: readPlacement(item()).opacity, start };
};

describe('reduce motion', () => {
  beforeEach(() => {
    resetReduceMotionCache();
    jest.useFakeTimers();
  });
  afterEach(async () => {
    await act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('fades nothing and hides components at once when the device asks for reduced motion', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);

    const { opacityBefore, opacity, start } = await hideWithFade();

    expect(opacityBefore).toBe(1);
    expect(opacity).toBe(0);
    expect(start).not.toHaveBeenCalled();
  });

  it("hides components at once with reduceMotion='always'", async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);

    const { opacityBefore, opacity, start } = await hideWithFade('always');

    expect(opacityBefore).toBe(1);
    expect(opacity).toBe(0);
    expect(start).not.toHaveBeenCalled();
  });

  it("still fades components out with reduceMotion='never'", async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);

    const { start } = await hideWithFade('never');

    // The exit fade is handed to the driver instead of hiding at once.
    expect(start).toHaveBeenCalledTimes(items.length);
  });

  it('still fades components out when the device allows motion', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);

    const { start } = await hideWithFade();

    // The exit fade is handed to the driver instead of hiding at once.
    expect(start).toHaveBeenCalledTimes(items.length);
  });
});
