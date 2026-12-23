import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, StyleSheet, Text } from 'react-native';

import type { AnimationDriver } from '../animation/types';
import { rnAnimatedDriver } from '../animation/rnAnimatedDriver';
import { CircleLayout } from '../CircleLayout';
import { resetReduceMotionCache } from '../hooks/useReduceMotion';
import {
  AnimationCombinationType,
  AnimationType,
  type AnimationProps,
  type CircleLayoutProps,
} from '../types';

// Native-driven values don't reach the test renderer, so drive everything
// from JS.
const jsDriver: typeof rnAnimatedDriver = {
  ...rnAnimatedDriver,
  timing: (value, toValue, config) =>
    rnAnimatedDriver.timing(value, toValue, config, false),
};

const base: AnimationProps = {
  animationConfigs: {},
  animationCombinationType: AnimationCombinationType.PARALLEL,
};
const layoutOnly: AnimationProps = {
  ...base,
  layoutAnimationConfig: { duration: 500 },
};

const items = [0, 1, 2].map((i) => <Text key={i}>Item {i}</Text>);

type Props = Partial<CircleLayoutProps<AnimationDriver>>;

const layout = (props: Props = {}) => (
  <CircleLayout
    components={items}
    radius={100}
    visible
    reduceMotion="never"
    animationDriver={jsDriver}
    animationProps={layoutOnly}
    {...props}
  />
);

const tick = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

// Where item `index` is drawn, relative to the circle's centre.
const position = (index: number) => {
  let node = screen.getByText(`Item ${index}`, {
    includeHiddenElements: true,
  }).parent;
  while (node && !StyleSheet.flatten(node.props.style)?.transform) {
    node = node.parent;
  }
  const [x, y] = StyleSheet.flatten(node!.props.style)!.transform as {
    translateX?: number;
    translateY?: number;
  }[];
  return { x: Number(x!.translateX), y: Number(y!.translateY) };
};
const distance = (index: number) =>
  Math.hypot(position(index).x, position(index).y);
// The angle item `index` is drawn at, in the library's convention.
const angle = (index: number) => {
  const { x, y } = position(index);
  return Math.atan2(-y, -x);
};

const sector = (index: number) =>
  String(
    screen.getByTestId(`circle-layout-bg-path-${index}`, {
      includeHiddenElements: true,
    }).props.d
  )
    .split(' ')
    .map(Number);
// The drawn radius and the angles of both edges of a pie sector.
const wedge = (index: number) => {
  const p = sector(index);
  // M cx cy L sx sy A r r 0 large sweep ex ey Z
  const [cx, cy, sx, sy, r, ex, ey] = [1, 2, 4, 5, 7, 12, 13].map((i) => p[i]!);
  const at = (x: number, y: number) => Math.atan2(cy! - y, cx! - x);
  return { radius: r!, start: at(sx!, sy!), end: at(ex!, ey!) };
};

// How far `to` is from `from`, clockwise, within one turn.
const turned = (from: number, to: number) =>
  (to - from + 4 * Math.PI) % (2 * Math.PI);

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  resetReduceMotionCache();
});

describe('layout animations', () => {
  describe('items', () => {
    it('moves to a new radius over the configured duration', async () => {
      const view = await render(layout());
      await tick(1000);
      await view.rerender(layout({ radius: 200 }));
      await tick(250);
      expect(distance(1)).toBeGreaterThan(110);
      expect(distance(1)).toBeLessThan(190);
      await tick(1000);
      expect(distance(1)).toBeCloseTo(200, 0);
    });

    it('retargets from where it is when the value changes again', async () => {
      const view = await render(layout());
      await tick(1000);
      await view.rerender(layout({ radius: 200 }));
      await tick(250);
      const midway = distance(1);
      await view.rerender(layout({ radius: 50 }));
      expect(distance(1)).toBeCloseTo(midway, 0);
      await tick(1000);
      expect(distance(1)).toBeCloseTo(50, 0);
    });

    it('takes the short way round when startAngle wraps past 0', async () => {
      const view = await render(layout());
      await tick(1000);
      await view.rerender(layout({ startAngle: -0.4 }));
      await tick(250);
      expect(angle(0)).toBeGreaterThan(-0.4);
      expect(angle(0)).toBeLessThan(0);
      await tick(1000);
      expect(angle(0)).toBeCloseTo(-0.4, 1);
    });

    it('stays on the circle after many turns in one direction', async () => {
      const view = await render(layout());
      for (let step = 1; step <= 12; step++) {
        await view.rerender(layout({ startAngle: step * 2 }));
        await tick(1000);
      }
      expect(distance(0)).toBeCloseTo(100, 0);
      expect(angle(0)).toBeCloseTo(Math.atan2(Math.sin(24), Math.cos(24)), 1);
    });

    it.each([
      ['sweepAngle', { sweepAngle: Math.PI }, Math.PI / 2],
      ['weights', { weights: [1, 2, 1] }, Math.PI / 2],
    ])('animates a change of %s', async (_, change, final) => {
      const view = await render(layout());
      await tick(1000);
      await view.rerender(layout(change));
      await tick(250);
      expect(angle(1)).not.toBeCloseTo(final, 1);
      expect(angle(1)).not.toBeCloseTo((2 * Math.PI) / 3, 1);
      await tick(1000);
      expect(angle(1)).toBeCloseTo(final, 1);
    });

    it('jumps without layoutAnimationConfig, even with entry animations', async () => {
      const animationProps: AnimationProps = {
        ...base,
        animationConfigs: {
          [AnimationType.LINEAR]: { duration: 500 },
          [AnimationType.CIRCULAR]: { duration: 500 },
        },
      };
      const view = await render(layout({ animationProps }));
      await tick(1000);
      await view.rerender(layout({ animationProps, radius: 200 }));
      expect(distance(1)).toBeCloseTo(200, 0);
    });

    it('jumps while reduce motion is on', async () => {
      const view = await render(layout({ reduceMotion: 'always' }));
      await view.rerender(layout({ reduceMotion: 'always', radius: 200 }));
      expect(distance(1)).toBeCloseTo(200, 0);
    });

    it('jumps to the target when reduce motion turns on mid-way', async () => {
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(false);
      const view = await render(layout());
      await tick(1000);
      await view.rerender(layout({ radius: 200 }));
      await tick(250);
      await view.rerender(layout({ radius: 200, reduceMotion: 'always' }));
      expect(distance(1)).toBeCloseTo(200, 0);
    });

    it('takes a new radius at once while hidden', async () => {
      const view = await render(layout());
      await tick(1000);
      await view.rerender(layout({ visible: false }));
      await tick(1000);
      await view.rerender(layout({ visible: false, radius: 200 }));
      expect(distance(1)).toBeCloseTo(200, 0);
    });

    it('stays in place when reduce motion turns off', async () => {
      let change: (enabled: boolean) => void = () => {};
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(true);
      jest
        .spyOn(AccessibilityInfo, 'addEventListener')
        .mockImplementation((_, listener) => {
          change = listener as unknown as (enabled: boolean) => void;
          return { remove: () => {} } as never;
        });
      resetReduceMotionCache();
      await render(layout({ reduceMotion: 'system', bgConfig: {} }));
      await tick(1000);
      await act(async () => change(false));
      await tick(1000);
      expect(distance(1)).toBeCloseTo(100, 0);
      expect(wedge(1).radius).toBeCloseTo(100);
      expect(wedge(1).start).toBeCloseTo(Math.PI / 3);
    });

    it('works with a driver that has no optional methods', async () => {
      const animationDriver = { ...jsDriver };
      delete animationDriver.getRestingValue;
      delete animationDriver.stopAnimation;
      const view = await render(layout({ animationDriver }));
      await tick(1000);
      await view.rerender(layout({ animationDriver, radius: 200 }));
      await tick(250);
      expect(distance(1)).toBeLessThan(190);
      await tick(1000);
      expect(distance(1)).toBeCloseTo(200, 0);
    });
  });

  describe('a change during an entry or exit', () => {
    const animationProps: AnimationProps = {
      ...layoutOnly,
      animationConfigs: { [AnimationType.LINEAR]: { duration: 500 } },
    };

    it('ends the entry at the new radius and reports it once', async () => {
      const onShowEnd = jest.fn();
      const view = await render(layout({ animationProps, onShowEnd }));
      await tick(250);
      await view.rerender(layout({ animationProps, onShowEnd, radius: 200 }));
      expect(onShowEnd).not.toHaveBeenCalled();
      await tick(1000);
      expect(distance(1)).toBeCloseTo(200, 0);
      expect(onShowEnd).toHaveBeenCalledTimes(1);
    });

    it('lets the exit finish and reports it once', async () => {
      const onHideEnd = jest.fn();
      const view = await render(layout({ animationProps, onHideEnd }));
      await tick(1000);
      const hidden = { animationProps, onHideEnd, visible: false };
      await view.rerender(layout(hidden));
      await tick(250);
      await view.rerender(layout({ ...hidden, radius: 200 }));
      expect(onHideEnd).not.toHaveBeenCalled();
      await tick(1000);
      expect(distance(1)).toBeCloseTo(0, 0);
      expect(onHideEnd).toHaveBeenCalledTimes(1);
    });

    it('does not report anything again for a change at rest', async () => {
      const onShowEnd = jest.fn();
      const view = await render(layout({ animationProps, onShowEnd }));
      await tick(1000);
      await view.rerender(layout({ animationProps, onShowEnd, radius: 200 }));
      await tick(1000);
      expect(onShowEnd).toHaveBeenCalledTimes(1);
    });
  });

  it('keeps the animationGap stagger on the first entry', async () => {
    const animationProps: AnimationProps = {
      animationConfigs: { [AnimationType.LINEAR]: { duration: 100 } },
      animationCombinationType: AnimationCombinationType.SEQUENCE,
      animationGap: 1000,
      layoutAnimationConfig: {},
    };
    await render(layout({ animationProps }));
    await tick(500);
    expect(distance(0)).toBeCloseTo(100, 0);
    expect(distance(1)).toBeCloseTo(0, 0);
  });

  it('retargets with the native driver', async () => {
    const error = jest.spyOn(console, 'error');
    const animationDriver = rnAnimatedDriver;
    const view = await render(layout({ animationDriver }));
    for (const props of [{ radius: 200 }, { startAngle: -0.4 }, {}]) {
      await view.rerender(layout({ animationDriver, ...props }));
      await tick(100);
    }
    await tick(1000);
    expect(error).not.toHaveBeenCalled();
  });

  describe('background sectors', () => {
    it('animates the radius and both edges', async () => {
      const view = await render(layout({ bgConfig: {} }));
      await tick(1000);
      const before = wedge(1);
      await view.rerender(layout({ bgConfig: {}, radius: 200, startAngle: 1 }));
      await tick(250);
      const midway = wedge(1);
      expect(midway.radius).toBeGreaterThan(110);
      expect(midway.radius).toBeLessThan(190);
      expect(midway.start - before.start).toBeGreaterThan(0.1);
      expect(midway.start - before.start).toBeLessThan(0.9);
      expect(turned(midway.start, midway.end)).toBeCloseTo(
        turned(before.start, before.end)
      );
      await tick(1000);
      expect(wedge(1).radius).toBeCloseTo(200);
      expect(wedge(1).start).toBeCloseTo(before.start + 1);
    });

    it('grows and sweeps in, collapses out, and follows a change', async () => {
      const animationProps: AnimationProps = {
        ...layoutOnly,
        animationConfigs: {
          [AnimationType.LINEAR]: { duration: 500 },
          [AnimationType.CIRCULAR]: { duration: 500 },
        },
      };
      const onShowEnd = jest.fn();
      const props = { animationProps, bgConfig: {}, onShowEnd };
      const view = await render(layout(props));
      await tick(250);
      expect(wedge(1).radius).toBeLessThan(90);
      await view.rerender(layout({ ...props, radius: 200, startAngle: 1 }));
      await tick(1000);
      expect(wedge(1).radius).toBeCloseTo(200);
      expect(wedge(1).start).toBeCloseTo(Math.PI / 3 + 1);
      expect(wedge(1).end).toBeCloseTo(Math.PI + 1 - 2 * Math.PI);
      expect(onShowEnd).toHaveBeenCalledTimes(1);
      await view.rerender(
        layout({ ...props, radius: 200, startAngle: 1, visible: false })
      );
      await tick(1000);
      expect(wedge(1).radius).toBeCloseTo(0);
    });

    it('draws the resting sector on the first frame', async () => {
      await render(layout({ bgConfig: {} }));
      expect(wedge(1).radius).toBeCloseTo(100);
      expect(wedge(1).start).toBeCloseTo(Math.PI / 3);
    });

    it('snaps an expandable sector to a new radius without the config', async () => {
      const bgConfig = { expandedOuterRadius: 300 };
      const view = await render(layout({ bgConfig, animationProps: base }));
      await tick(1000);
      await view.rerender(
        layout({ bgConfig, animationProps: base, radius: 200 })
      );
      expect(wedge(1).radius).toBeCloseTo(200);
    });

    it('animates an expandable sector to a new radius with the config', async () => {
      const bgConfig = { expandedOuterRadius: 300 };
      const view = await render(layout({ bgConfig }));
      await tick(1000);
      await view.rerender(layout({ bgConfig, radius: 200 }));
      await tick(250);
      expect(wedge(1).radius).toBeLessThan(190);
      await tick(1000);
      expect(wedge(1).radius).toBeCloseTo(200);
    });

    it('draws an expandable sector that has an inner radius', async () => {
      const bgConfig = { expandedOuterRadius: 300, innerRadius: 40 };

      // The radius is interpolated from 0, so the path has to keep the same
      // shape all the way down for the interpolation to be built at all.
      await render(layout({ bgConfig, animationProps: base }));

      expect(sector(0).length).toBeGreaterThan(0);
    });
  });

  describe('container size', () => {
    const minWidth = () =>
      StyleSheet.flatten(screen.toJSON()!.props.style).minWidth;

    it('keeps the larger size until the change has finished', async () => {
      const view = await render(layout());
      await tick(1000);
      await view.rerender(layout({ radius: 50 }));
      await tick(250);
      expect(minWidth()).toBe(200);
      await tick(1000);
      expect(minWidth()).toBe(100);
    });

    it('grows at once', async () => {
      const view = await render(layout());
      await view.rerender(layout({ radius: 200 }));
      expect(minWidth()).toBe(400);
    });

    it('keeps a sector canvas large enough while it shrinks', async () => {
      const width = () =>
        screen.getByTestId('circle-layout-bg-svg-0', {
          includeHiddenElements: true,
        }).props.width;
      const view = await render(layout({ bgConfig: {} }));
      await tick(1000);
      const before = width();
      await view.rerender(layout({ bgConfig: {}, radius: 50 }));
      await tick(250);
      expect(width()).toBe(before);
      await tick(1000);
      expect(width()).toBeLessThan(before);
    });
  });
});

describe('animation configs', () => {
  it('rejects a type it does not know', async () => {
    const animationProps = {
      ...base,
      animationConfigs: { spinAnimationConfig: {} },
    } as unknown as AnimationProps;
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(render(layout({ animationProps }))).rejects.toHaveProperty(
      'errors.0.message',
      'Unrecognized config type'
    );
  });
});
